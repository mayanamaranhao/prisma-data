-- migrations/001_initial_schema.sql
-- Plataforma MLOps — Schema inicial
-- Rodar com: psql $DSN -f migrations/001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Workspaces ────────────────────────────────────────────────────────────────
CREATE TABLE workspaces (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(255) NOT NULL,
    slug        VARCHAR(100) NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Usuários / RBAC ───────────────────────────────────────────────────────────
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(320) NOT NULL UNIQUE,
    hashed_password TEXT,
    workspace_id    UUID NOT NULL REFERENCES workspaces(id),
    role            VARCHAR(50) NOT NULL DEFAULT 'viewer', -- admin | engineer | viewer
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Pipelines ─────────────────────────────────────────────────────────────────
CREATE TABLE pipelines (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name         VARCHAR(255) NOT NULL,
    description  TEXT,
    steps        JSONB NOT NULL DEFAULT '[]',
    labels       JSONB NOT NULL DEFAULT '{}',
    workspace_id UUID NOT NULL REFERENCES workspaces(id),
    created_by   UUID NOT NULL REFERENCES users(id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pipelines_workspace ON pipelines(workspace_id);

-- ── Runs ──────────────────────────────────────────────────────────────────────
CREATE TABLE runs (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pipeline_id  UUID NOT NULL REFERENCES pipelines(id),
    status       VARCHAR(50) NOT NULL DEFAULT 'pending',
    trigger_type VARCHAR(50) NOT NULL DEFAULT 'manual',
    parameters   JSONB NOT NULL DEFAULT '{}',
    started_at   TIMESTAMPTZ,
    finished_at  TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_runs_pipeline ON runs(pipeline_id);
CREATE INDEX idx_runs_status   ON runs(status);

CREATE TABLE step_runs (
    step_id     VARCHAR(255) NOT NULL,
    run_id      UUID NOT NULL REFERENCES runs(id),
    status      VARCHAR(50) NOT NULL DEFAULT 'pending',
    retry_count INT NOT NULL DEFAULT 0,
    logs        TEXT,
    started_at  TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    PRIMARY KEY (step_id, run_id)
);

-- ── Models ────────────────────────────────────────────────────────────────────
CREATE TABLE models (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name         VARCHAR(255) NOT NULL,
    description  TEXT,
    workspace_id UUID NOT NULL REFERENCES workspaces(id),
    created_by   UUID NOT NULL REFERENCES users(id),
    tags         TEXT[] NOT NULL DEFAULT '{}',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (workspace_id, name)
);

CREATE TABLE model_versions (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id     UUID NOT NULL REFERENCES models(id),
    version      VARCHAR(50) NOT NULL,
    stage        VARCHAR(50) NOT NULL DEFAULT 'none',
    artifact_uri TEXT NOT NULL,
    framework    VARCHAR(100),
    run_id       UUID,
    pipeline_id  UUID REFERENCES pipelines(id),
    dataset_id   TEXT,
    metrics      JSONB NOT NULL DEFAULT '{}',
    params       JSONB NOT NULL DEFAULT '{}',
    created_by   UUID NOT NULL REFERENCES users(id),
    approved_by  UUID REFERENCES users(id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (model_id, version)
);

CREATE INDEX idx_model_versions_model  ON model_versions(model_id);
CREATE INDEX idx_model_versions_stage  ON model_versions(stage);

CREATE TABLE model_transitions (
    id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    version_id UUID NOT NULL REFERENCES model_versions(id),
    from_stage VARCHAR(50) NOT NULL,
    to_stage   VARCHAR(50) NOT NULL,
    actor_id   UUID NOT NULL REFERENCES users(id),
    comment    TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Experiments ───────────────────────────────────────────────────────────────
CREATE TABLE experiments (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name         VARCHAR(255) NOT NULL,
    workspace_id UUID NOT NULL REFERENCES workspaces(id),
    created_by   UUID NOT NULL REFERENCES users(id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE experiment_runs (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    experiment_id UUID NOT NULL REFERENCES experiments(id),
    pipeline_run_id UUID REFERENCES runs(id),
    status        VARCHAR(50) NOT NULL DEFAULT 'running',
    params        JSONB NOT NULL DEFAULT '{}',
    metrics       JSONB NOT NULL DEFAULT '{}',
    artifacts     JSONB NOT NULL DEFAULT '[]',
    tags          JSONB NOT NULL DEFAULT '{}',
    started_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at   TIMESTAMPTZ
);

CREATE INDEX idx_exp_runs_experiment ON experiment_runs(experiment_id);

-- ── Monitoramento ─────────────────────────────────────────────────────────────
CREATE TABLE metric_snapshots (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id     UUID NOT NULL REFERENCES models(id),
    version_id   UUID NOT NULL REFERENCES model_versions(id),
    metrics      JSONB NOT NULL DEFAULT '{}',
    sample_count BIGINT NOT NULL DEFAULT 0,
    ts           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_snapshots_model_ts ON metric_snapshots(model_id, ts DESC);

CREATE TABLE drift_reports (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id     UUID NOT NULL REFERENCES models(id),
    version_id   UUID NOT NULL REFERENCES model_versions(id),
    feature      VARCHAR(255) NOT NULL,
    psi          DOUBLE PRECISION NOT NULL,
    kl_div       DOUBLE PRECISION NOT NULL,
    drift_score  DOUBLE PRECISION NOT NULL,
    is_drift     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE alerts (
    id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id   UUID NOT NULL REFERENCES models(id),
    version_id UUID NOT NULL REFERENCES model_versions(id),
    type       VARCHAR(100) NOT NULL,
    severity   VARCHAR(50)  NOT NULL,
    message    TEXT NOT NULL,
    value      DOUBLE PRECISION,
    threshold  DOUBLE PRECISION,
    resolved   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_model_resolved ON alerts(model_id, resolved);

-- ── Auditoria (imutável) ──────────────────────────────────────────────────────
CREATE TABLE audit_log (
    id         BIGSERIAL PRIMARY KEY,
    actor_id   UUID NOT NULL,
    action     VARCHAR(100) NOT NULL,
    resource   VARCHAR(100) NOT NULL,
    resource_id TEXT NOT NULL,
    payload    JSONB,
    ip_address INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_actor      ON audit_log(actor_id);
CREATE INDEX idx_audit_resource   ON audit_log(resource, resource_id);
CREATE INDEX idx_audit_created_at ON audit_log(created_at DESC);
