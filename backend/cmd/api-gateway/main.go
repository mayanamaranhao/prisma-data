package main

import (
	"log"
	"os"

	"github.com/seu-org/mlops-platform/internal/model"
	"github.com/seu-org/mlops-platform/internal/pipeline"
)

func main() {
	store := newMemoryStore()
	publisher := noopPublisher{}

	pipelineService := pipeline.NewService(store, publisher)
	modelService := model.NewService(store, publisher)
	router := SetupRouter(pipelineService, modelService)

	port := os.Getenv("SERVER_PORT")
	if port == "" {
		port = "8080"
	}

	if err := router.Run(":" + port); err != nil {
		log.Fatalf("failed to start API Gateway: %v", err)
	}
}
