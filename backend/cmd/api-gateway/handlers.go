package main

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/seu-org/mlops-platform/internal/model"
	"github.com/seu-org/mlops-platform/internal/pipeline"
)

// ── Pipeline handlers ─────────────────────────────────────────────────────────

type PipelineHandler struct {
	svc *pipeline.Service
}

func (h *PipelineHandler) Create(c *gin.Context) {
	var body struct {
		Name        string          `json:"name" binding:"required"`
		Description string          `json:"description"`
		Steps       []pipeline.Step `json:"steps" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	workspaceID := c.GetString("workspace_id")
	userID := c.GetString("user_id")

	p, err := h.svc.CreatePipeline(c.Request.Context(), body.Name, workspaceID, userID, body.Steps)
	if err != nil {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, p)
}

func (h *PipelineHandler) TriggerRun(c *gin.Context) {
	pipelineID := c.Param("id")
	var body struct {
		TriggerType string            `json:"trigger_type"`
		Parameters  map[string]string `json:"parameters"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		body.TriggerType = "manual"
	}

	run, err := h.svc.TriggerRun(c.Request.Context(), pipelineID, body.TriggerType, body.Parameters)
	if err != nil {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusAccepted, run)
}

func (h *PipelineHandler) GetRun(c *gin.Context) {
	run, err := h.svc.GetRun(c.Request.Context(), c.Param("run_id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "run not found"})
		return
	}
	c.JSON(http.StatusOK, run)
}

func (h *PipelineHandler) CancelRun(c *gin.Context) {
	if err := h.svc.CancelRun(c.Request.Context(), c.Param("run_id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "cancelled"})
}

// ── Model Registry handlers ───────────────────────────────────────────────────

type ModelHandler struct {
	svc *model.Service
}

func (h *ModelHandler) RegisterVersion(c *gin.Context) {
	var body struct {
		ModelID     string             `json:"model_id" binding:"required"`
		Version     string             `json:"version" binding:"required"`
		ArtifactURI string             `json:"artifact_uri" binding:"required"`
		Framework   string             `json:"framework" binding:"required"`
		RunID       string             `json:"run_id"`
		Metrics     map[string]float64 `json:"metrics"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID := c.GetString("user_id")
	v, err := h.svc.RegisterVersion(c.Request.Context(),
		body.ModelID, body.Version, body.ArtifactURI,
		body.Framework, body.RunID, userID, body.Metrics)
	if err != nil {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, v)
}

func (h *ModelHandler) PromoteStage(c *gin.Context) {
	versionID := c.Param("version_id")
	var body struct {
		Stage   model.Stage `json:"stage" binding:"required"`
		Comment string      `json:"comment"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID := c.GetString("user_id")
	if err := h.svc.PromoteStage(c.Request.Context(), versionID, body.Stage, userID, body.Comment); err != nil {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"version_id": versionID, "new_stage": body.Stage})
}

func (h *ModelHandler) Rollback(c *gin.Context) {
	var body struct {
		Reason string `json:"reason"`
	}
	_ = c.ShouldBindJSON(&body)

	userID := c.GetString("user_id")
	if err := h.svc.Rollback(c.Request.Context(), c.Param("model_id"), userID, body.Reason); err != nil {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "rolled back"})
}

// ── Middleware ────────────────────────────────────────────────────────────────

func authMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		token := c.GetHeader("Authorization")
		if token == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "token required"})
			return
		}
		// TODO: validar JWT e extrair claims
		c.Set("user_id", "usr_demo")
		c.Set("workspace_id", "ws_demo")
		c.Next()
	}
}

func rateLimitMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		// TODO: sliding window via Redis
		c.Next()
	}
}

func requestLogger() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		c.Next()
		_ = start // TODO: log latência com zap
	}
}

// ── Router ────────────────────────────────────────────────────────────────────

func SetupRouter(pipelineSvc *pipeline.Service, modelSvc *model.Service) *gin.Engine {
	r := gin.New()
	r.Use(requestLogger(), gin.Recovery())

	v1 := r.Group("/api/v1")
	v1.Use(authMiddleware(), rateLimitMiddleware())

	ph := &PipelineHandler{svc: pipelineSvc}
	mh := &ModelHandler{svc: modelSvc}

	// Pipelines
	pipes := v1.Group("/pipelines")
	{
		pipes.POST("", ph.Create)
		pipes.POST("/:id/runs", ph.TriggerRun)
		pipes.GET("/runs/:run_id", ph.GetRun)
		pipes.POST("/runs/:run_id/cancel", ph.CancelRun)
	}

	// Models
	models := v1.Group("/models")
	{
		models.POST("/versions", mh.RegisterVersion)
		models.PUT("/versions/:version_id/stage", mh.PromoteStage)
		models.POST("/:model_id/rollback", mh.Rollback)
	}

	// Health
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status": "ok",
			"time":   time.Now().UTC(),
		})
	})

	// Métricas Prometheus
	r.GET("/metrics", prometheusHandler())

	return r
}

func prometheusHandler() gin.HandlerFunc {
	return func(c *gin.Context) {
		// TODO: expor métricas via prometheus/client_golang
		c.String(http.StatusOK, "# prometheus metrics endpoint\n")
	}
}

// ignorado pelo compilador — apenas para demonstrar uso de strconv
var _ = strconv.Itoa
