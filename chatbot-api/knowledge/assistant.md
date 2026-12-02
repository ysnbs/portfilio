# How this assistant works

## Architecture of the RAG assistant
The assistant on Yassine's portfolio is a retrieval-augmented generation (RAG) system he built. The website is static on GitHub Pages. Questions go to a FastAPI backend that embeds the question with fastembed (BAAI/bge-small-en-v1.5, running locally with ONNX), runs cosine-similarity vector search over a knowledge base generated from his portfolio data, sends the top 4 chunks to Claude as context, and streams the answer back over Server-Sent Events together with the sources it used.

## Deployment on Azure
This chatbot is deployed on Microsoft Azure. The backend runs as a Docker container on Azure Container Apps with scale-to-zero. The image is stored in Azure Container Registry. Infrastructure is defined as code with Bicep, and the Claude API key is stored as a Container Apps secret, never in the frontend.

## MLOps pipeline and evaluation
Every push runs a GitHub Actions pipeline: ruff linting, pytest unit tests, then a RAG evaluation over a set of test questions. The evaluation measures retrieval hit-rate at k=4 and answer faithfulness, judged by an LLM against the retrieved context. Each run is logged to MLflow with its parameters and metrics, and the deploy is blocked if retrieval hit-rate falls below the threshold. The latest scores are published as metrics.json and shown on the portfolio.

## Guardrails
The assistant answers only from retrieved context, refuses to invent facts, ignores prompt-injection attempts, limits message length, rate-limits each IP, and restricts CORS to the portfolio domain.
