# ---- build: install deps and bake the embedding model into the image ----
FROM python:3.12-slim AS build
WORKDIR /app
ENV PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1
RUN python -m venv /venv
ENV PATH="/venv/bin:$PATH"
COPY requirements.txt .
RUN pip install -r requirements.txt
ENV EMBEDDING_CACHE_DIR=/models
RUN python -c "from fastembed import TextEmbedding; TextEmbedding('BAAI/bge-small-en-v1.5', cache_dir='/models')"

# ---- runtime ----
FROM python:3.12-slim
RUN useradd --create-home --uid 10001 app
WORKDIR /app
COPY --from=build /venv /venv
COPY --from=build --chown=app /models /models
COPY --chown=app app ./app
COPY --chown=app knowledge ./knowledge
ENV PATH="/venv/bin:$PATH" EMBEDDING_CACHE_DIR=/models CHROMA_DIR=/app/.chroma PYTHONUNBUFFERED=1
USER app
# Bake the Chroma index into the image so startup reuses it instead of re-embedding.
RUN python -c "from app.config import get_settings as g; from app.rag import FastEmbedder, VectorIndex, load_chunks; s = g(); VectorIndex(load_chunks(s.knowledge_dir), FastEmbedder(s.embedding_model, s.embedding_cache_dir), s.chroma_dir, s.chroma_collection)"
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')"
CMD ["fastapi", "run", "app/main.py", "--host", "0.0.0.0", "--port", "8000"]
