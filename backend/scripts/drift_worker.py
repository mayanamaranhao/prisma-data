"""
Drift Worker — consome eventos do Redis Streams e calcula PSI/KL divergence.
"""
import os
import json
import time
import math
import logging
import redis

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("drift-worker")

REDIS_ADDR = os.getenv("REDIS_ADDR", "localhost:6379")
STREAM_KEY  = "drift.detect"
GROUP_NAME  = "drift-workers"
CONSUMER    = f"drift-worker-{os.getpid()}"
EPS         = 1e-10

def get_redis():
    host, port = REDIS_ADDR.split(":")
    return redis.Redis(host=host, port=int(port), decode_responses=True)

def calculate_psi(expected: list[float], actual: list[float]) -> float:
    psi = 0.0
    for e, a in zip(expected, actual):
        e = max(e, EPS)
        a = max(a, EPS)
        psi += (a - e) * math.log(a / e)
    return round(psi, 6)

def calculate_kl(p: list[float], q: list[float]) -> float:
    kl = 0.0
    for pi, qi in zip(p, q):
        pi = max(pi, EPS)
        qi = max(qi, EPS)
        kl += pi * math.log(pi / qi)
    return round(kl, 6)

def process_event(r: redis.Redis, event: dict):
    model_id   = event.get("model_id")
    version_id = event.get("version_id")
    feature    = event.get("feature")
    reference  = json.loads(event.get("reference", "[]"))
    current    = json.loads(event.get("current", "[]"))

    if not reference or not current or len(reference) != len(current):
        log.warning("Evento inválido: distribuições ausentes ou incompatíveis")
        return

    psi   = calculate_psi(reference, current)
    kl    = calculate_kl(reference, current)
    drift = psi > 0.20

    result = {
        "model_id":   model_id,
        "version_id": version_id,
        "feature":    feature,
        "psi":        psi,
        "kl_div":     kl,
        "drift_score": min(psi / 0.25, 1.0),
        "is_drift":   drift,
    }
    log.info("Drift report: %s", result)

    # Publica resultado para o monitor service consumir
    r.xadd("drift.result", result)

    if drift:
        severity = "critical" if psi > 0.25 else "warning"
        alert = {
            "model_id":   model_id,
            "version_id": version_id,
            "type":       "drift",
            "severity":   severity,
            "message":    f"Data drift detectado na feature {feature} (PSI={psi:.3f})",
            "value":      str(psi),
            "threshold":  "0.20",
        }
        r.xadd("alert.fired", alert)
        log.warning("DRIFT detectado — feature=%s PSI=%.3f severity=%s", feature, psi, severity)

def ensure_consumer_group(r: redis.Redis):
    try:
        r.xgroup_create(STREAM_KEY, GROUP_NAME, id="0", mkstream=True)
        log.info("Consumer group '%s' criado", GROUP_NAME)
    except redis.exceptions.ResponseError as e:
        if "BUSYGROUP" in str(e):
            log.info("Consumer group '%s' já existe", GROUP_NAME)
        else:
            raise

def main():
    log.info("Drift Worker iniciado (consumer=%s)", CONSUMER)
    r = None

    # Aguarda Redis ficar disponível
    for attempt in range(30):
        try:
            r = get_redis()
            r.ping()
            log.info("Redis conectado")
            break
        except Exception as e:
            log.warning("Redis indisponível, tentativa %d/30: %s", attempt + 1, e)
            time.sleep(2)
    else:
        log.error("Não foi possível conectar ao Redis. Encerrando.")
        return

    ensure_consumer_group(r)

    log.info("Aguardando eventos no stream '%s'...", STREAM_KEY)
    while True:
        try:
            messages = r.xreadgroup(
                GROUP_NAME, CONSUMER, {STREAM_KEY: ">"}, count=10, block=5000
            )
            if not messages:
                continue

            for _stream, entries in messages:
                for msg_id, data in entries:
                    try:
                        process_event(r, data)
                        r.xack(STREAM_KEY, GROUP_NAME, msg_id)
                    except Exception as e:
                        log.error("Erro ao processar mensagem %s: %s", msg_id, e)
        except redis.exceptions.ConnectionError as e:
            log.error("Conexão Redis perdida: %s. Reconectando...", e)
            time.sleep(3)
            r = get_redis()

if __name__ == "__main__":
    main()
