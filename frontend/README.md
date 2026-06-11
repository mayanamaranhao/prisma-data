# Prisma Data

Plataforma web para governança de dados, inteligência de recomendação e operação MLOps.

## Principais módulos

- **Ecossistema:** visão executiva dos ativos, qualidade, recomendação e modelos.
- **Governança de Dados:** Data Quality Score, disponibilidade, incidentes, adoção, stewardship, treinamento e conformidade.
- **Recommendation Intelligence:** scanner de tracking, cliques, conversão, GMV, GMV/click, top 25 itens e experimentos.
- **MLOps:** pipelines, registry, drift e monitoramento.
- **Temas:** modo claro e escuro, com preferência salva no navegador.

## Executar localmente

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Scanner de URL

Sem `VITE_API_URL`, o scanner usa um diagnóstico demonstrativo no frontend. Para análise real, implemente:

```text
POST /api/v1/scanner/readiness
```

Payload:

```json
{ "url": "https://www.exemplo.com/produto/123" }
```

A coleta real de conversão e GMV exige SDK de tracking, integração de analytics ou integração com o backend do cliente.
