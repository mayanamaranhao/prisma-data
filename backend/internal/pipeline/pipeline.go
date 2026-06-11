package pipeline

import (
	"context"
	"time"

	"github.com/google/uuid"
)

// ── Entidades de domínio ──────────────────────────────────────────────────────

type Status string

const (
	StatusPending   Status = "pending"
	StatusRunning   Status = "running"
	StatusSucceeded Status = "succeeded"
	StatusFailed    Status = "failed"
	StatusCancelled Status = "cancelled"
)

// Step representa um nó no DAG.
type Step struct {
	ID         string            `json:"id"`
	Name       string            `json:"name"`
	Image      string            `json:"image"` // imagem Docker ou runtime
	Command    []string          `json:"command"`
	Env        map[string]string `json:"env"`
	DependsOn  []string          `json:"depends_on"` // IDs dos steps predecessores
	RetryLimit int               `json:"retry_limit"`
	TimeoutSec int               `json:"timeout_sec"`
}

// Pipeline é a definição declarativa do fluxo.
type Pipeline struct {
	ID          string            `json:"id"`
	Name        string            `json:"name"`
	Description string            `json:"description"`
	Steps       []Step            `json:"steps"`
	Labels      map[string]string `json:"labels"`
	CreatedBy   string            `json:"created_by"`
	WorkspaceID string            `json:"workspace_id"`
	CreatedAt   time.Time         `json:"created_at"`
	UpdatedAt   time.Time         `json:"updated_at"`
}

// Run é uma execução concreta de um Pipeline.
type Run struct {
	ID          string            `json:"id"`
	PipelineID  string            `json:"pipeline_id"`
	Status      Status            `json:"status"`
	TriggerType string            `json:"trigger_type"` // manual | schedule | webhook | cd
	Parameters  map[string]string `json:"parameters"`
	StepRuns    []StepRun         `json:"step_runs"`
	StartedAt   *time.Time        `json:"started_at,omitempty"`
	FinishedAt  *time.Time        `json:"finished_at,omitempty"`
	CreatedAt   time.Time         `json:"created_at"`
}

// StepRun é o estado de execução de um Step dentro de um Run.
type StepRun struct {
	StepID     string     `json:"step_id"`
	RunID      string     `json:"run_id"`
	Status     Status     `json:"status"`
	RetryCount int        `json:"retry_count"`
	Logs       string     `json:"logs,omitempty"`
	StartedAt  *time.Time `json:"started_at,omitempty"`
	FinishedAt *time.Time `json:"finished_at,omitempty"`
}

// ── Helpers ───────────────────────────────────────────────────────────────────

func NewPipeline(name, workspaceID, createdBy string, steps []Step) *Pipeline {
	now := time.Now().UTC()
	return &Pipeline{
		ID:          uuid.NewString(),
		Name:        name,
		WorkspaceID: workspaceID,
		CreatedBy:   createdBy,
		Steps:       steps,
		Labels:      make(map[string]string),
		CreatedAt:   now,
		UpdatedAt:   now,
	}
}

func NewRun(pipelineID, triggerType string, params map[string]string) *Run {
	return &Run{
		ID:          uuid.NewString(),
		PipelineID:  pipelineID,
		Status:      StatusPending,
		TriggerType: triggerType,
		Parameters:  params,
		CreatedAt:   time.Now().UTC(),
	}
}

// ── Interfaces de repositório (ports) ─────────────────────────────────────────

type Repository interface {
	CreatePipeline(ctx context.Context, p *Pipeline) error
	GetPipeline(ctx context.Context, id string) (*Pipeline, error)
	ListPipelines(ctx context.Context, workspaceID string, limit, offset int) ([]*Pipeline, error)
	UpdatePipeline(ctx context.Context, p *Pipeline) error
	DeletePipeline(ctx context.Context, id string) error

	CreateRun(ctx context.Context, r *Run) error
	GetRun(ctx context.Context, id string) (*Run, error)
	ListRuns(ctx context.Context, pipelineID string, limit, offset int) ([]*Run, error)
	UpdateRunStatus(ctx context.Context, runID string, status Status) error
	UpdateStepRun(ctx context.Context, sr *StepRun) error
}

// ── Service (casos de uso) ────────────────────────────────────────────────────

type Service struct {
	repo      Repository
	publisher EventPublisher
}

// EventPublisher é a interface para publicar eventos na fila.
type EventPublisher interface {
	Publish(ctx context.Context, topic string, payload any) error
}

func NewService(repo Repository, pub EventPublisher) *Service {
	return &Service{repo: repo, publisher: pub}
}

func (s *Service) CreatePipeline(ctx context.Context, name, workspaceID, userID string, steps []Step) (*Pipeline, error) {
	p := NewPipeline(name, workspaceID, userID, steps)
	if err := validateDAG(p.Steps); err != nil {
		return nil, err
	}
	if err := s.repo.CreatePipeline(ctx, p); err != nil {
		return nil, err
	}
	return p, nil
}

func (s *Service) TriggerRun(ctx context.Context, pipelineID, triggerType string, params map[string]string) (*Run, error) {
	if _, err := s.repo.GetPipeline(ctx, pipelineID); err != nil {
		return nil, err
	}
	run := NewRun(pipelineID, triggerType, params)
	if err := s.repo.CreateRun(ctx, run); err != nil {
		return nil, err
	}
	// publica evento para o DAG Worker consumir
	_ = s.publisher.Publish(ctx, "pipeline.run", map[string]string{
		"run_id":      run.ID,
		"pipeline_id": pipelineID,
	})
	return run, nil
}

func (s *Service) CancelRun(ctx context.Context, runID string) error {
	return s.repo.UpdateRunStatus(ctx, runID, StatusCancelled)
}

func (s *Service) GetRun(ctx context.Context, runID string) (*Run, error) {
	return s.repo.GetRun(ctx, runID)
}

// validateDAG verifica que não há ciclos e que todos os depends_on existem.
func validateDAG(steps []Step) error {
	ids := make(map[string]bool, len(steps))
	for _, s := range steps {
		ids[s.ID] = true
	}
	for _, s := range steps {
		for _, dep := range s.DependsOn {
			if !ids[dep] {
				return &ErrInvalidDAG{StepID: s.ID, MissingDep: dep}
			}
		}
	}
	// TODO: detecção de ciclo via DFS
	return nil
}

type ErrInvalidDAG struct {
	StepID     string
	MissingDep string
}

func (e *ErrInvalidDAG) Error() string {
	return "step " + e.StepID + " depende de step inexistente: " + e.MissingDep
}
