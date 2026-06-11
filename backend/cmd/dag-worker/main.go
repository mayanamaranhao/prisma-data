package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"os/exec"
	"sync"
	"time"
)

// RunEvent é o payload publicado quando uma Run é criada.
type RunEvent struct {
	RunID      string `json:"run_id"`
	PipelineID string `json:"pipeline_id"`
}

// StepResult carrega o resultado de um step individual.
type StepResult struct {
	StepID  string
	Success bool
	Logs    string
	Err     error
}

// DAGExecutor executa um pipeline respeitando dependências entre steps.
type DAGExecutor struct {
	maxParallel int
}

func NewDAGExecutor(maxParallel int) *DAGExecutor {
	if maxParallel <= 0 {
		maxParallel = 4
	}
	return &DAGExecutor{maxParallel: maxParallel}
}

// Execute recebe os steps e roda em ordem topológica, em paralelo onde possível.
func (e *DAGExecutor) Execute(ctx context.Context, runID string, steps []StepDef) error {
	// 1. Ordenação topológica
	order, err := topologicalSort(steps)
	if err != nil {
		return fmt.Errorf("DAG inválido: %w", err)
	}

	// 2. Rastreamento de estados
	completed := make(map[string]bool)
	failed := make(map[string]bool)
	var mu sync.Mutex
	sem := make(chan struct{}, e.maxParallel)

	for _, wave := range order {
		var wg sync.WaitGroup
		results := make(chan StepResult, len(wave))

		for _, stepID := range wave {
			step := findStep(steps, stepID)
			if step == nil {
				continue
			}

			// Verifica se alguma dep falhou
			mu.Lock()
			depFailed := false
			for _, dep := range step.DependsOn {
				if failed[dep] {
					depFailed = true
					break
				}
			}
			mu.Unlock()

			if depFailed {
				failed[step.ID] = true
				log.Printf("[%s] step %s ignorado (dep falhou)", runID, step.ID)
				continue
			}

			wg.Add(1)
			sem <- struct{}{} // adquire slot
			go func(s StepDef) {
				defer wg.Done()
				defer func() { <-sem }() // libera slot
				result := executeStep(ctx, runID, s)
				results <- result
			}(*step)
		}

		wg.Wait()
		close(results)

		for r := range results {
			mu.Lock()
			if r.Success {
				completed[r.StepID] = true
			} else {
				failed[r.StepID] = true
				log.Printf("[%s] step %s falhou: %v", runID, r.StepID, r.Err)
			}
			mu.Unlock()
		}

		if len(failed) > 0 {
			return fmt.Errorf("run %s falhou em %d step(s)", runID, len(failed))
		}
	}

	log.Printf("[%s] todos os %d steps concluídos com sucesso", runID, len(completed))
	return nil
}

// StepDef é a versão simplificada de pipeline.Step usada pelo worker.
type StepDef struct {
	ID        string
	Image     string
	Command   []string
	Env       map[string]string
	DependsOn []string
	Timeout   time.Duration
}

// executeStep roda o step: Docker, subprocess, ou k8s Job (simplificado aqui como exec).
func executeStep(ctx context.Context, runID string, step StepDef) StepResult {
	timeout := step.Timeout
	if timeout == 0 {
		timeout = 30 * time.Minute
	}

	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()

	log.Printf("[%s] iniciando step %s (image: %s)", runID, step.ID, step.Image)

	// Para fins de exemplo: executa como subprocesso local.
	// Em produção: disparar um k8s Job ou container Docker.
	if len(step.Command) == 0 {
		return StepResult{StepID: step.ID, Success: true, Logs: "no-op step"}
	}

	cmd := exec.CommandContext(ctx, step.Command[0], step.Command[1:]...)
	cmd.Env = os.Environ()
	for k, v := range step.Env {
		cmd.Env = append(cmd.Env, k+"="+v)
	}

	out, err := cmd.CombinedOutput()
	if err != nil {
		return StepResult{StepID: step.ID, Success: false, Logs: string(out), Err: err}
	}
	return StepResult{StepID: step.ID, Success: true, Logs: string(out)}
}

// topologicalSort retorna camadas (waves) de steps que podem ser executados em paralelo.
func topologicalSort(steps []StepDef) ([][]string, error) {
	inDegree := make(map[string]int)
	adj := make(map[string][]string)

	for _, s := range steps {
		if _, ok := inDegree[s.ID]; !ok {
			inDegree[s.ID] = 0
		}
		for _, dep := range s.DependsOn {
			adj[dep] = append(adj[dep], s.ID)
			inDegree[s.ID]++
		}
	}

	var waves [][]string
	for len(inDegree) > 0 {
		var wave []string
		for id, deg := range inDegree {
			if deg == 0 {
				wave = append(wave, id)
			}
		}
		if len(wave) == 0 {
			return nil, fmt.Errorf("ciclo detectado no DAG")
		}
		waves = append(waves, wave)
		for _, id := range wave {
			delete(inDegree, id)
			for _, next := range adj[id] {
				inDegree[next]--
			}
		}
	}
	return waves, nil
}

func findStep(steps []StepDef, id string) *StepDef {
	for i := range steps {
		if steps[i].ID == id {
			return &steps[i]
		}
	}
	return nil
}

// ── Entrypoint do worker ──────────────────────────────────────────────────────

func startDAGWorker(redisAddr string) {
	executor := NewDAGExecutor(4)
	log.Println("DAG Worker iniciado, aguardando eventos em", redisAddr)

	// Loop simplificado — em produção usa go-redis XREAD com consumer groups
	for {
		// Simula leitura de evento da fila
		rawEvent := `{"run_id":"run-001","pipeline_id":"pipe-001"}`
		var ev RunEvent
		if err := json.Unmarshal([]byte(rawEvent), &ev); err != nil {
			log.Println("erro ao deserializar evento:", err)
			time.Sleep(time.Second)
			continue
		}

		// TODO: buscar definição do pipeline no Pipeline Service via gRPC
		steps := []StepDef{
			{ID: "fetch-data", Image: "python:3.11", Command: []string{"python", "fetch.py"}},
			{ID: "train", Image: "pytorch:2.3", Command: []string{"python", "train.py"},
				DependsOn: []string{"fetch-data"}},
			{ID: "evaluate", Image: "python:3.11", Command: []string{"python", "eval.py"},
				DependsOn: []string{"train"}},
		}

		go func(runID string, steps []StepDef) {
			if err := executor.Execute(context.Background(), runID, steps); err != nil {
				log.Printf("Run %s falhou: %v", runID, err)
			}
		}(ev.RunID, steps)

		time.Sleep(100 * time.Millisecond) // back-off simples
	}
}

func main() {
	redisAddr := os.Getenv("REDIS_ADDR")
	if redisAddr == "" {
		redisAddr = "localhost:6379"
	}
	startDAGWorker(redisAddr)
}
