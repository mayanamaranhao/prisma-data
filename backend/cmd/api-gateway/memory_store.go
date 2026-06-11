package main

import (
	"context"
	"errors"
	"sort"
	"sync"

	"github.com/seu-org/mlops-platform/internal/model"
	"github.com/seu-org/mlops-platform/internal/pipeline"
)

var errNotFound = errors.New("resource not found")

type noopPublisher struct{}

func (noopPublisher) Publish(context.Context, string, any) error {
	return nil
}

type memoryStore struct {
	mu sync.RWMutex

	pipelines   map[string]*pipeline.Pipeline
	runs        map[string]*pipeline.Run
	models      map[string]*model.Model
	versions    map[string]*model.Version
	transitions map[string][]*model.Transition
}

func newMemoryStore() *memoryStore {
	return &memoryStore{
		pipelines:   make(map[string]*pipeline.Pipeline),
		runs:        make(map[string]*pipeline.Run),
		models:      make(map[string]*model.Model),
		versions:    make(map[string]*model.Version),
		transitions: make(map[string][]*model.Transition),
	}
}

func (s *memoryStore) CreatePipeline(_ context.Context, value *pipeline.Pipeline) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.pipelines[value.ID] = value
	return nil
}

func (s *memoryStore) GetPipeline(_ context.Context, id string) (*pipeline.Pipeline, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	value, ok := s.pipelines[id]
	if !ok {
		return nil, errNotFound
	}
	return value, nil
}

func (s *memoryStore) ListPipelines(_ context.Context, workspaceID string, limit, offset int) ([]*pipeline.Pipeline, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	values := make([]*pipeline.Pipeline, 0)
	for _, value := range s.pipelines {
		if value.WorkspaceID == workspaceID {
			values = append(values, value)
		}
	}
	sort.Slice(values, func(i, j int) bool { return values[i].CreatedAt.Before(values[j].CreatedAt) })
	return paginate(values, limit, offset), nil
}

func (s *memoryStore) UpdatePipeline(_ context.Context, value *pipeline.Pipeline) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, ok := s.pipelines[value.ID]; !ok {
		return errNotFound
	}
	s.pipelines[value.ID] = value
	return nil
}

func (s *memoryStore) DeletePipeline(_ context.Context, id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, ok := s.pipelines[id]; !ok {
		return errNotFound
	}
	delete(s.pipelines, id)
	return nil
}

func (s *memoryStore) CreateRun(_ context.Context, value *pipeline.Run) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.runs[value.ID] = value
	return nil
}

func (s *memoryStore) GetRun(_ context.Context, id string) (*pipeline.Run, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	value, ok := s.runs[id]
	if !ok {
		return nil, errNotFound
	}
	return value, nil
}

func (s *memoryStore) ListRuns(_ context.Context, pipelineID string, limit, offset int) ([]*pipeline.Run, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	values := make([]*pipeline.Run, 0)
	for _, value := range s.runs {
		if value.PipelineID == pipelineID {
			values = append(values, value)
		}
	}
	sort.Slice(values, func(i, j int) bool { return values[i].CreatedAt.Before(values[j].CreatedAt) })
	return paginate(values, limit, offset), nil
}

func (s *memoryStore) UpdateRunStatus(_ context.Context, runID string, status pipeline.Status) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	value, ok := s.runs[runID]
	if !ok {
		return errNotFound
	}
	value.Status = status
	return nil
}

func (s *memoryStore) UpdateStepRun(_ context.Context, value *pipeline.StepRun) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	run, ok := s.runs[value.RunID]
	if !ok {
		return errNotFound
	}
	for index := range run.StepRuns {
		if run.StepRuns[index].StepID == value.StepID {
			run.StepRuns[index] = *value
			return nil
		}
	}
	run.StepRuns = append(run.StepRuns, *value)
	return nil
}

func (s *memoryStore) CreateModel(_ context.Context, value *model.Model) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.models[value.ID] = value
	return nil
}

func (s *memoryStore) GetModel(_ context.Context, id string) (*model.Model, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	value, ok := s.models[id]
	if !ok {
		return nil, errNotFound
	}
	return value, nil
}

func (s *memoryStore) GetModelByName(_ context.Context, workspaceID, name string) (*model.Model, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, value := range s.models {
		if value.WorkspaceID == workspaceID && value.Name == name {
			return value, nil
		}
	}
	return nil, errNotFound
}

func (s *memoryStore) ListModels(_ context.Context, workspaceID string) ([]*model.Model, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	values := make([]*model.Model, 0)
	for _, value := range s.models {
		if value.WorkspaceID == workspaceID {
			values = append(values, value)
		}
	}
	return values, nil
}

func (s *memoryStore) CreateVersion(_ context.Context, value *model.Version) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.versions[value.ID] = value
	return nil
}

func (s *memoryStore) GetVersion(_ context.Context, id string) (*model.Version, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	value, ok := s.versions[id]
	if !ok {
		return nil, errNotFound
	}
	return value, nil
}

func (s *memoryStore) GetVersionByNumber(_ context.Context, modelID, version string) (*model.Version, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, value := range s.versions {
		if value.ModelID == modelID && value.Version == version {
			return value, nil
		}
	}
	return nil, errNotFound
}

func (s *memoryStore) ListVersions(_ context.Context, modelID string) ([]*model.Version, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	values := make([]*model.Version, 0)
	for _, value := range s.versions {
		if value.ModelID == modelID {
			values = append(values, value)
		}
	}
	sort.Slice(values, func(i, j int) bool { return values[i].CreatedAt.After(values[j].CreatedAt) })
	return values, nil
}

func (s *memoryStore) GetLatestByStage(_ context.Context, modelID string, stage model.Stage) (*model.Version, error) {
	values, err := s.ListVersions(context.Background(), modelID)
	if err != nil {
		return nil, err
	}
	for _, value := range values {
		if value.Stage == stage {
			return value, nil
		}
	}
	return nil, errNotFound
}

func (s *memoryStore) UpdateVersionStage(_ context.Context, id string, stage model.Stage) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	value, ok := s.versions[id]
	if !ok {
		return errNotFound
	}
	value.Stage = stage
	return nil
}

func (s *memoryStore) CreateTransition(_ context.Context, value *model.Transition) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.transitions[value.VersionID] = append(s.transitions[value.VersionID], value)
	return nil
}

func (s *memoryStore) ListTransitions(_ context.Context, versionID string) ([]*model.Transition, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return append([]*model.Transition(nil), s.transitions[versionID]...), nil
}

func paginate[T any](values []T, limit, offset int) []T {
	if offset < 0 {
		offset = 0
	}
	if offset >= len(values) {
		return []T{}
	}
	end := len(values)
	if limit > 0 && offset+limit < end {
		end = offset + limit
	}
	return values[offset:end]
}
