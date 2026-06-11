# MLOps Platform — Backend

Stack: **Go 1.22** (serviços principais) · **Python 3.11** (workers de drift) · **PostgreSQL 16** · **Redis 7** · **MinIO / S3**

---

## Estrutura de pastas

```
mlops-platform/
├── cmd/
│   └── api-gateway/        # Entrypoint HTTP (Gin)
├── internal/
│   ├── pipeline/           # Domínio: Pipeline + DAG Worker
│   ├── model/              # Domínio: Model Registry
│   ├── monitor/            # Domínio: Métricas + Drift
│   ├── experiment/         # Domínio: Experiment tracking
│   ├── storage/            # Adapter: S3 / GCS / ADLS
│   ├── queue/              # Adapter: Redis Streams
│   └── adapters/
│       ├── databricks/     # Client REST Databricks + MLflow
│       ├── aws/            # SageMaker + S3
│       ├── gcp/            # Vertex AI + GCS
│       └── azure/          # Azure ML + ADLS
├── pkg/
│   ├── config/             # Leitura de configuração (Viper)
│   ├── logger/             # Zap logger estruturado
│   ├── errors/             # Erros de domínio tipados
│   └── middleware/         # Auth, rate limit, CORS
├── migrations/             # SQL migrations numeradas
├── docker/                 # Dockerfiles + docker-compose
└── scripts/                # Seed, lint, test
```

---

## Início rápido (dev local)

```bash
# 1. Subir infra (Postgres, Redis, MinIO, Grafana)
docker compose -f docker/docker-compose.yml up -d postgres redis minio

# 2. Rodar migrations
psql postgres://mlops:mlops_secret@localhost:5432/mlops -f migrations/001_initial_schema.sql

# 3. Rodar a API
go run ./cmd/api-gateway

# 4. Rodar o DAG Worker
go run ./internal/pipeline/dag_worker.go

# 5. (opcional) Subir toda a stack
docker compose -f docker/docker-compose.yml up --build
```

---

## Endpoints principais

| Método | Path | Descrição |
|--------|------|-----------|
| `POST` | `/api/v1/pipelines` | Criar pipeline |
| `POST` | `/api/v1/pipelines/:id/runs` | Disparar execução |
| `GET`  | `/api/v1/pipelines/runs/:run_id` | Status de uma run |
| `POST` | `/api/v1/pipelines/runs/:run_id/cancel` | Cancelar run |
| `POST` | `/api/v1/models/versions` | Registrar versão de modelo |
| `PUT`  | `/api/v1/models/versions/:id/stage` | Promover stage |
| `POST` | `/api/v1/models/:model_id/rollback` | Rollback para versão anterior |
| `GET`  | `/health` | Health check |
| `GET`  | `/metrics` | Métricas Prometheus |

---

## Variáveis de ambiente

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `DATABASE_DSN` | Connection string PostgreSQL | — |
| `REDIS_ADDR` | Endereço Redis | `localhost:6379` |
| `STORAGE_PROVIDER` | `s3` \| `gcs` \| `adls` \| `local` | `local` |
| `STORAGE_BUCKET` | Bucket de artefatos | — |
| `AUTH_JWT_SECRET` | Chave para assinar JWT | — |
| `SERVER_ENVIRONMENT` | `dev` \| `staging` \| `prod` | `dev` |

---

## Próximos módulos

- [ ] `internal/experiment/` — Experiment tracking (MLflow-compat)
- [ ] `internal/feature/` — Feature Store com versionamento
- [ ] `internal/adapters/aws/` — SageMaker training jobs
- [ ] `internal/adapters/gcp/` — Vertex AI pipelines
- [ ] gRPC entre serviços (substituir chamadas HTTP internas)
- [ ] `pkg/middleware/audit.go` — Log de auditoria imutável
- [ ] Frontend React (próximo passo)
