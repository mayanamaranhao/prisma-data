package databricks

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// Client é o adapter para a API REST do Databricks.
type Client struct {
	host       string
	token      string
	httpClient *http.Client
}

func NewClient(host, token string) *Client {
	return &Client{
		host:  host,
		token: token,
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

// ── Jobs API ──────────────────────────────────────────────────────────────────

type RunJobRequest struct {
	JobID         int64             `json:"job_id"`
	NotebookParams map[string]string `json:"notebook_params,omitempty"`
	PythonParams  []string          `json:"python_params,omitempty"`
}

type RunJobResponse struct {
	RunID int64 `json:"run_id"`
}

type RunState struct {
	LifeCycleState string `json:"life_cycle_state"` // PENDING | RUNNING | TERMINATED
	ResultState    string `json:"result_state"`     // SUCCESS | FAILED | CANCELED
	StateMessage   string `json:"state_message"`
}

type RunStatusResponse struct {
	RunID  int64    `json:"run_id"`
	State  RunState `json:"state"`
	RunURL string   `json:"run_page_url"`
}

// RunJob dispara um Databricks Job e retorna o run_id.
func (c *Client) RunJob(ctx context.Context, req RunJobRequest) (*RunJobResponse, error) {
	resp, err := c.post(ctx, "/api/2.1/jobs/run-now", req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	var result RunJobResponse
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("decode RunJob response: %w", err)
	}
	return &result, nil
}

// GetRunStatus consulta o status de um Databricks run.
func (c *Client) GetRunStatus(ctx context.Context, runID int64) (*RunStatusResponse, error) {
	resp, err := c.get(ctx, fmt.Sprintf("/api/2.1/jobs/runs/get?run_id=%d", runID))
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	var result RunStatusResponse
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("decode RunStatus response: %w", err)
	}
	return &result, nil
}

// WaitForRun aguarda o job terminar (poll com back-off).
func (c *Client) WaitForRun(ctx context.Context, runID int64) (*RunStatusResponse, error) {
	ticker := time.NewTicker(10 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-ticker.C:
			status, err := c.GetRunStatus(ctx, runID)
			if err != nil {
				return nil, err
			}
			switch status.State.LifeCycleState {
			case "TERMINATED", "SKIPPED", "INTERNAL_ERROR":
				return status, nil
			}
		}
	}
}

// ── MLflow API (via Databricks) ───────────────────────────────────────────────

type MLflowRun struct {
	Info struct {
		RunID      string `json:"run_id"`
		Status     string `json:"status"`
		StartTime  int64  `json:"start_time"`
		EndTime    int64  `json:"end_time"`
		ArtifactURI string `json:"artifact_uri"`
	} `json:"info"`
	Data struct {
		Metrics []struct {
			Key   string  `json:"key"`
			Value float64 `json:"value"`
		} `json:"metrics"`
		Params []struct {
			Key   string `json:"key"`
			Value string `json:"value"`
		} `json:"params"`
	} `json:"data"`
}

// GetMLflowRun lê os dados de uma run do MLflow rastreado no Databricks.
func (c *Client) GetMLflowRun(ctx context.Context, runID string) (*MLflowRun, error) {
	resp, err := c.get(ctx, "/api/2.0/mlflow/runs/get?run_id="+runID)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	var result struct {
		Run MLflowRun `json:"run"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("decode MLflowRun: %w", err)
	}
	return &result.Run, nil
}

// ── HTTP helpers ──────────────────────────────────────────────────────────────

func (c *Client) post(ctx context.Context, path string, body any) (*http.Response, error) {
	b, err := json.Marshal(body)
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.host+path, bytes.NewReader(b))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.token)
	return c.do(req)
}

func (c *Client) get(ctx context.Context, path string) (*http.Response, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.host+path, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+c.token)
	return c.do(req)
}

func (c *Client) do(req *http.Request) (*http.Response, error) {
	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode >= 400 {
		body, _ := io.ReadAll(resp.Body)
		resp.Body.Close()
		return nil, fmt.Errorf("databricks API error %d: %s", resp.StatusCode, string(body))
	}
	return resp, nil
}
