package model

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
)

// ── Stage do ciclo de vida ────────────────────────────────────────────────────

type Stage string

const (
	StageNone       Stage = "none"       // recém-registrado
	StageStaging    Stage = "staging"    // passou nos testes automáticos
	StageProduction Stage = "production" // aprovado para prod
	StageArchived   Stage = "archived"   // deprecado
)

// ── Entidades ─────────────────────────────────────────────────────────────────

// Model é a definição lógica de um modelo (nome + workspace).
type Model struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	WorkspaceID string    `json:"workspace_id"`
	CreatedBy   string    `json:"created_by"`
	Tags        []string  `json:"tags"`
	CreatedAt   time.Time `json:"created_at"`
}

// Version é uma versão concreta de um Model (semântica major.minor.patch).
type Version struct {
	ID          string             `json:"id"`
	ModelID     string             `json:"model_id"`
	Version     string             `json:"version"` // e.g. "1.2.0"
	Stage       Stage              `json:"stage"`
	ArtifactURI string             `json:"artifact_uri"` // s3://bucket/path
	Framework   string             `json:"framework"`    // sklearn | pytorch | tf | mlflow | custom
	RunID       string             `json:"run_id"`       // experimento que gerou este modelo
	PipelineID  string             `json:"pipeline_id"`  // pipeline de treino
	DatasetID   string             `json:"dataset_id"`   // dataset de treino (lineage)
	Metrics     map[string]float64 `json:"metrics"`
	Params      map[string]string  `json:"params"`
	CreatedBy   string             `json:"created_by"`
	ApprovedBy  string             `json:"approved_by,omitempty"`
	CreatedAt   time.Time          `json:"created_at"`
	UpdatedAt   time.Time          `json:"updated_at"`
}

// Transition registra cada mudança de stage (trilha de auditoria).
type Transition struct {
	ID        string    `json:"id"`
	VersionID string    `json:"version_id"`
	FromStage Stage     `json:"from_stage"`
	ToStage   Stage     `json:"to_stage"`
	ActorID   string    `json:"actor_id"`
	Comment   string    `json:"comment"`
	CreatedAt time.Time `json:"created_at"`
}

// ── Helpers ───────────────────────────────────────────────────────────────────

func NewVersion(modelID, version, artifactURI, framework, createdBy string) *Version {
	now := time.Now().UTC()
	return &Version{
		ID:          uuid.NewString(),
		ModelID:     modelID,
		Version:     version,
		Stage:       StageNone,
		ArtifactURI: artifactURI,
		Framework:   framework,
		CreatedBy:   createdBy,
		Metrics:     make(map[string]float64),
		Params:      make(map[string]string),
		CreatedAt:   now,
		UpdatedAt:   now,
	}
}

// ── Repository (port) ─────────────────────────────────────────────────────────

type Repository interface {
	CreateModel(ctx context.Context, m *Model) error
	GetModel(ctx context.Context, id string) (*Model, error)
	GetModelByName(ctx context.Context, workspaceID, name string) (*Model, error)
	ListModels(ctx context.Context, workspaceID string) ([]*Model, error)

	CreateVersion(ctx context.Context, v *Version) error
	GetVersion(ctx context.Context, id string) (*Version, error)
	GetVersionByNumber(ctx context.Context, modelID, version string) (*Version, error)
	ListVersions(ctx context.Context, modelID string) ([]*Version, error)
	GetLatestByStage(ctx context.Context, modelID string, stage Stage) (*Version, error)
	UpdateVersionStage(ctx context.Context, id string, stage Stage) error

	CreateTransition(ctx context.Context, t *Transition) error
	ListTransitions(ctx context.Context, versionID string) ([]*Transition, error)
}

// ── Service ───────────────────────────────────────────────────────────────────

type EventPublisher interface {
	Publish(ctx context.Context, topic string, payload any) error
}

type Service struct {
	repo Repository
	pub  EventPublisher
}

func NewService(repo Repository, pub EventPublisher) *Service {
	return &Service{repo: repo, pub: pub}
}

// RegisterVersion registra uma nova versão do modelo.
func (s *Service) RegisterVersion(ctx context.Context, modelID, version, artifactURI, framework, runID, userID string, metrics map[string]float64) (*Version, error) {
	v := NewVersion(modelID, version, artifactURI, framework, userID)
	v.RunID = runID
	v.Metrics = metrics

	if err := s.repo.CreateVersion(ctx, v); err != nil {
		return nil, err
	}

	// notifica CD Worker
	_ = s.pub.Publish(ctx, "model.registered", map[string]string{
		"version_id": v.ID,
		"model_id":   modelID,
	})
	return v, nil
}

// PromoteStage move uma versão para o próximo estágio após validação.
func (s *Service) PromoteStage(ctx context.Context, versionID string, toStage Stage, actorID, comment string) error {
	v, err := s.repo.GetVersion(ctx, versionID)
	if err != nil {
		return err
	}

	if err := validateTransition(v.Stage, toStage); err != nil {
		return err
	}

	t := &Transition{
		ID:        uuid.NewString(),
		VersionID: versionID,
		FromStage: v.Stage,
		ToStage:   toStage,
		ActorID:   actorID,
		Comment:   comment,
		CreatedAt: time.Now().UTC(),
	}

	if err := s.repo.CreateTransition(ctx, t); err != nil {
		return err
	}
	if err := s.repo.UpdateVersionStage(ctx, versionID, toStage); err != nil {
		return err
	}

	_ = s.pub.Publish(ctx, "model.stage_changed", map[string]string{
		"version_id": versionID,
		"from_stage": string(v.Stage),
		"to_stage":   string(toStage),
	})
	return nil
}

// Rollback promove a versão anterior de production de volta, arquivando a atual.
func (s *Service) Rollback(ctx context.Context, modelID, actorID, reason string) error {
	versions, err := s.repo.ListVersions(ctx, modelID)
	if err != nil {
		return err
	}

	var current, previous *Version
	for _, v := range versions {
		if v.Stage == StageProduction {
			if current == nil {
				current = v
			} else {
				previous = v
				break
			}
		}
	}
	if current == nil {
		return fmt.Errorf("nenhuma versão em produção encontrada para o modelo %s", modelID)
	}

	if err := s.PromoteStage(ctx, current.ID, StageArchived, actorID, "rollback: "+reason); err != nil {
		return err
	}
	if previous != nil {
		return s.PromoteStage(ctx, previous.ID, StageProduction, actorID, "rollback restaurado")
	}
	return nil
}

// validateTransition aplica as regras de fluxo de estágio.
func validateTransition(from, to Stage) error {
	allowed := map[Stage][]Stage{
		StageNone:       {StageStaging, StageArchived},
		StageStaging:    {StageProduction, StageNone, StageArchived},
		StageProduction: {StageArchived},
		StageArchived:   {},
	}
	for _, s := range allowed[from] {
		if s == to {
			return nil
		}
	}
	return fmt.Errorf("transição inválida: %s → %s", from, to)
}
