# How this assistant works

## Architecture of the RAG assistant
The assistant on Yassine's portfolio is a retrieval-augmented generation (RAG) system he built. The website is static on GitHub Pages. Questions go to a FastAPI backend that embeds the question with fastembed (BAAI/bge-small-en-v1.5, running locally with ONNX), searches a ChromaDB vector database (cosine similarity) built from his portfolio data, sends the top 6 chunks as context to an LLM on Groq (openai/gpt-oss-120b), and streams the answer back over Server-Sent Events together with the sources it used. The knowledge base includes overview sections (all projects, all certifications, all skills) so list questions get complete answers.

## Deployment on Vercel and Azure-ready
The chatbot API runs serverless on Vercel, built automatically from the GitHub repository, and the Groq API key is stored as a Vercel environment variable, never in the frontend. It is also ready to deploy on Microsoft Azure: the repository ships a Docker image, a Bicep template for Azure Container Apps (secrets, scale-to-zero, health probes) and a GitHub Actions deploy job that turns on once the Azure registry and resource group are configured.

## MLOps pipeline and evaluation
Every push runs a GitHub Actions pipeline: ruff linting, pytest unit tests, then a RAG evaluation over a set of test questions. The evaluation measures retrieval hit-rate at k=6 and answer faithfulness, scored from 1 to 5 by an LLM judge on Groq against the retrieved context. Each run is logged to MLflow with its parameters and metrics, and the pipeline fails if retrieval hit-rate falls below the threshold. The latest scores are published as metrics.json and shown on the portfolio.

## Guardrails
The assistant answers only from retrieved context, refuses to invent facts, ignores prompt-injection attempts, limits message length, rate-limits each IP, and restricts CORS to the portfolio domain.
