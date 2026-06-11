package monitor

import (
	"context"
	"math"
	"time"

	"github.com/google/uuid"
)

// ── Entidades ─────────────────────────────────────────────────────────────────

type AlertSeverity string

const (
	SeverityInfo     AlertSeverity = "info"
	SeverityWarning  AlertSeverity = "warning"
	SeverityCritical AlertSeverity = "critical"
)

type MetricSnapshot struct {
	ID          string             `json:"id"`
	ModelID     string             `json:"model_id"`
	VersionID   string             `json:"version_id"`
	Timestamp   time.Time          `json:"timestamp"`
	Metrics     map[string]float64 `json:"metrics"` // accuracy, f1, auc, latency_p99...
	SampleCount int64              `json:"sample_count"`
}

type DriftReport struct {
	ID          string             `json:"id"`
	ModelID     string             `json:"model_id"`
	VersionID   string             `json:"version_id"`
	Feature     string             `json:"feature"`
	PSI         float64            `json:"psi"`          // Population Stability Index
	KLDiv       float64            `json:"kl_divergence"`
	DriftScore  float64            `json:"drift_score"`  // 0–1 normalizado
	IsDrift     bool               `json:"is_drift"`     // threshold: PSI > 0.2
	CreatedAt   time.Time          `json:"created_at"`
}

type Alert struct {
	ID        string        `json:"id"`
	ModelID   string        `json:"model_id"`
	VersionID string        `json:"version_id"`
	Type      string        `json:"type"` // drift | performance | latency | sla
	Severity  AlertSeverity `json:"severity"`
	Message   string        `json:"message"`
	Value     float64       `json:"value"`
	Threshold float64       `json:"threshold"`
	Resolved  bool          `json:"resolved"`
	CreatedAt time.Time     `json:"created_at"`
}

// ── Repository (port) ─────────────────────────────────────────────────────────

type Repository interface {
	SaveSnapshot(ctx context.Context, s *MetricSnapshot) error
	ListSnapshots(ctx context.Context, modelID string, since time.Time) ([]*MetricSnapshot, error)

	SaveDriftReport(ctx context.Context, r *DriftReport) error
	ListDriftReports(ctx context.Context, modelID string) ([]*DriftReport, error)

	CreateAlert(ctx context.Context, a *Alert) error
	ListAlerts(ctx context.Context, modelID string, resolved bool) ([]*Alert, error)
	ResolveAlert(ctx context.Context, id string) error
}

// Notifier envia alertas para canais externos (Slack, PagerDuty, webhook).
type Notifier interface {
	Send(ctx context.Context, a *Alert) error
}

// ── Service ───────────────────────────────────────────────────────────────────

type Service struct {
	repo     Repository
	notifier Notifier
}

func NewService(repo Repository, notifier Notifier) *Service {
	return &Service{repo: repo, notifier: notifier}
}

// RecordMetrics persiste um snapshot de métricas de produção.
func (s *Service) RecordMetrics(ctx context.Context, modelID, versionID string, metrics map[string]float64, sampleCount int64) error {
	snap := &MetricSnapshot{
		ID:          uuid.NewString(),
		ModelID:     modelID,
		VersionID:   versionID,
		Timestamp:   time.Now().UTC(),
		Metrics:     metrics,
		SampleCount: sampleCount,
	}
	if err := s.repo.SaveSnapshot(ctx, snap); err != nil {
		return err
	}

	// Verifica SLA de performance
	if acc, ok := metrics["accuracy"]; ok && acc < 0.75 {
		return s.fireAlert(ctx, modelID, versionID, "performance", SeverityCritical,
			"accuracy abaixo do threshold", acc, 0.75)
	}
	if lat, ok := metrics["latency_p99_ms"]; ok && lat > 500 {
		return s.fireAlert(ctx, modelID, versionID, "latency", SeverityWarning,
			"latência p99 acima de 500ms", lat, 500)
	}
	return nil
}

// DetectDrift calcula PSI entre distribuição de referência e atual.
// ref e curr são histogramas normalizados (soma = 1).
func (s *Service) DetectDrift(ctx context.Context, modelID, versionID, feature string, ref, curr []float64) (*DriftReport, error) {
	psi := calculatePSI(ref, curr)
	kl := calculateKL(ref, curr)

	report := &DriftReport{
		ID:         uuid.NewString(),
		ModelID:    modelID,
		VersionID:  versionID,
		Feature:    feature,
		PSI:        psi,
		KLDiv:      kl,
		DriftScore: math.Min(psi/0.25, 1.0), // normaliza para 0–1
		IsDrift:    psi > 0.20,
		CreatedAt:  time.Now().UTC(),
	}

	if err := s.repo.SaveDriftReport(ctx, report); err != nil {
		return nil, err
	}

	if report.IsDrift {
		severity := SeverityWarning
		if psi > 0.25 {
			severity = SeverityCritical
		}
		_ = s.fireAlert(ctx, modelID, versionID, "drift",
			severity, "data drift detectado na feature "+feature, psi, 0.20)
	}

	return report, nil
}

func (s *Service) fireAlert(ctx context.Context, modelID, versionID, alertType string, severity AlertSeverity, msg string, value, threshold float64) error {
	a := &Alert{
		ID:        uuid.NewString(),
		ModelID:   modelID,
		VersionID: versionID,
		Type:      alertType,
		Severity:  severity,
		Message:   msg,
		Value:     value,
		Threshold: threshold,
		CreatedAt: time.Now().UTC(),
	}
	if err := s.repo.CreateAlert(ctx, a); err != nil {
		return err
	}
	return s.notifier.Send(ctx, a)
}

// ── Algoritmos de drift ───────────────────────────────────────────────────────

// calculatePSI — Population Stability Index
// PSI < 0.10: estável | 0.10–0.20: monitorar | > 0.20: drift
func calculatePSI(expected, actual []float64) float64 {
	const eps = 1e-10
	var psi float64
	for i := range expected {
		e := math.Max(expected[i], eps)
		a := math.Max(actual[i], eps)
		psi += (a - e) * math.Log(a/e)
	}
	return psi
}

// calculateKL — KL Divergence (P || Q)
func calculateKL(p, q []float64) float64 {
	const eps = 1e-10
	var kl float64
	for i := range p {
		pi := math.Max(p[i], eps)
		qi := math.Max(q[i], eps)
		kl += pi * math.Log(pi/qi)
	}
	return kl
}
