"""Small RAG index: markdown chunks -> fastembed vectors -> ChromaDB cosine search."""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import chromadb
import numpy as np
from chromadb.config import Settings as ChromaSettings


class Embedder(Protocol):
    def embed(self, texts: list[str]) -> np.ndarray: ...


class FastEmbedder:
    """Local ONNX embeddings (no external API), ~130MB model downloaded once."""

    def __init__(self, model_name: str, cache_dir: str | None = None) -> None:
        from fastembed import TextEmbedding

        self.name = model_name
        self._model = TextEmbedding(model_name=model_name, cache_dir=cache_dir)

    def embed(self, texts: list[str]) -> np.ndarray:
        return np.asarray(list(self._model.embed(texts)), dtype=np.float32)


@dataclass(frozen=True)
class Chunk:
    id: str
    title: str
    text: str


@dataclass(frozen=True)
class Hit:
    chunk: Chunk
    score: float


def load_chunks(knowledge_dir: Path) -> list[Chunk]:
    """Split each markdown file on '## ' headings; the file's '# ' title prefixes each chunk."""
    chunks: list[Chunk] = []
    for path in sorted(knowledge_dir.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        doc_title_match = re.search(r"^# (.+)$", raw, flags=re.M)
        doc_title = doc_title_match.group(1).strip() if doc_title_match else path.stem
        sections = re.split(r"^## ", raw, flags=re.M)
        intro = re.sub(r"^# .+$", "", sections[0], flags=re.M).strip()
        if intro:
            chunks.append(Chunk(id=f"{path.stem}#intro", title=doc_title, text=intro))
        for sec in sections[1:]:
            heading, _, body = sec.partition("\n")
            body = body.strip()
            if body:
                chunks.append(
                    Chunk(
                        id=f"{path.stem}#{_slug(heading)}",
                        title=heading.strip(),
                        text=f"{doc_title} / {heading.strip()}\n{body}",
                    )
                )
    return chunks


def _slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


class VectorIndex:
    """Chunks stored in a ChromaDB collection (cosine space); embeddings come from our own Embedder.

    With `persist_dir` the collection lives on disk and is reused across restarts as long as the
    chunks and the embedder are unchanged (fingerprint stored in the collection metadata).
    Without it, an in-memory client is used (tests).
    """

    def __init__(
        self,
        chunks: list[Chunk],
        embedder: Embedder,
        persist_dir: Path | None = None,
        collection: str = "portfolio",
    ) -> None:
        if not chunks:
            raise ValueError("Knowledge base is empty")
        self.chunks = chunks
        self.embedder = embedder
        self._by_id = {c.id: c for c in chunks}

        settings = ChromaSettings(anonymized_telemetry=False)
        if persist_dir is not None:
            client = chromadb.PersistentClient(path=str(persist_dir), settings=settings)
        else:
            client = chromadb.EphemeralClient(settings=settings)

        fingerprint = _fingerprint(chunks, embedder)
        existing = {c.name for c in client.list_collections()}
        if collection in existing:
            col = client.get_collection(collection, embedding_function=None)
            meta = col.metadata or {}
            if meta.get("fingerprint") == fingerprint and col.count() == len(chunks):
                self.collection = col
                self.rebuilt = False
                return
            client.delete_collection(collection)

        col = client.create_collection(
            collection,
            metadata={"hnsw:space": "cosine", "fingerprint": fingerprint},
            embedding_function=None,
        )
        vectors = _normalize(embedder.embed([c.text for c in chunks]))
        col.add(
            ids=[c.id for c in chunks],
            documents=[c.text for c in chunks],
            metadatas=[{"title": c.title} for c in chunks],
            embeddings=vectors.tolist(),
        )
        self.collection = col
        self.rebuilt = True

    def search(self, query: str, k: int = 4, min_score: float = 0.0) -> list[Hit]:
        q = _normalize(self.embedder.embed([query]))[0]
        res = self.collection.query(
            query_embeddings=[q.tolist()], n_results=min(k, len(self.chunks)), include=["distances"]
        )
        hits = []
        for cid, dist in zip(res["ids"][0], res["distances"][0], strict=True):
            score = 1.0 - float(dist)  # cosine distance -> cosine similarity
            if score >= min_score:
                hits.append(Hit(self._by_id[cid], score))
        return hits


def _fingerprint(chunks: list[Chunk], embedder: Embedder) -> str:
    h = hashlib.sha256(getattr(embedder, "name", type(embedder).__name__).encode())
    for c in chunks:
        h.update(f"\0{c.id}\0{c.title}\0{c.text}".encode())
    return h.hexdigest()


def _normalize(m: np.ndarray) -> np.ndarray:
    norms = np.linalg.norm(m, axis=1, keepdims=True)
    return m / np.clip(norms, 1e-12, None)
