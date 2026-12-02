"""FastAPI service for the portfolio RAG assistant."""

from __future__ import annotations

import logging
import time
from collections import defaultdict, deque
from collections.abc import AsyncIterable
from contextlib import asynccontextmanager
from typing import Literal

import anthropic
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.sse import EventSourceResponse, ServerSentEvent
from pydantic import BaseModel, Field

from .config import Settings, get_settings
from .llm import ClaudeAnswerer
from .rag import FastEmbedder, VectorIndex, load_chunks

log = logging.getLogger("portfolio-rag")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=500)
    history: list[Turn] = Field(default_factory=list, max_length=12)


class Source(BaseModel):
    id: str
    title: str
    score: float


class Health(BaseModel):
    status: Literal["ok"]
    chunks: int
    model: str


class Metrics(BaseModel):
    requests: int
    errors: int
    p95_latency_ms: float | None
    mean_top_score: float | None


class Stats:
    def __init__(self) -> None:
        self.requests = 0
        self.errors = 0
        self.latencies: deque[float] = deque(maxlen=500)
        self.top_scores: deque[float] = deque(maxlen=500)

    def snapshot(self) -> Metrics:
        lat = sorted(self.latencies)
        p95 = lat[int(0.95 * (len(lat) - 1))] if lat else None
        mean = sum(self.top_scores) / len(self.top_scores) if self.top_scores else None
        return Metrics(requests=self.requests, errors=self.errors, p95_latency_ms=p95, mean_top_score=mean)


class RateLimiter:
    def __init__(self, per_minute: int) -> None:
        self.per_minute = per_minute
        self.hits: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        q = self.hits[key]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= self.per_minute:
            return False
        q.append(now)
        return True


def create_app(index: VectorIndex | None = None, answerer=None, settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.index = index or VectorIndex(
            load_chunks(settings.knowledge_dir),
            FastEmbedder(settings.embedding_model, settings.embedding_cache_dir),
            persist_dir=settings.chroma_dir,
            collection=settings.chroma_collection,
        )
        app.state.answerer = answerer or ClaudeAnswerer(
            settings.anthropic_api_key, settings.claude_model, settings.claude_effort, settings.max_answer_tokens
        )
        app.state.stats = Stats()
        app.state.limiter = RateLimiter(settings.rate_limit_per_minute)
        log.info("index ready chunks=%d", len(app.state.index.chunks))
        yield

    app = FastAPI(title="Portfolio RAG Assistant", lifespan=lifespan, max_body_size=16_384)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type", "Accept"],
    )

    def client_ip(request: Request) -> str:
        fwd = request.headers.get("x-forwarded-for")
        return fwd.split(",")[0].strip() if fwd else (request.client.host if request.client else "unknown")

    def rate_limited(request: Request) -> None:
        if not request.app.state.limiter.allow(client_ip(request)):
            raise HTTPException(status_code=429, detail="Too many requests, try again in a minute.")

    @app.get("/health")
    async def health(request: Request) -> Health:
        return Health(status="ok", chunks=len(request.app.state.index.chunks), model=settings.claude_model)

    @app.get("/metrics")
    async def metrics(request: Request) -> Metrics:
        return request.app.state.stats.snapshot()

    @app.post("/chat", response_class=EventSourceResponse, dependencies=[Depends(rate_limited)])
    async def chat(body: ChatRequest, request: Request) -> AsyncIterable[ServerSentEvent]:
        state = request.app.state
        started = time.perf_counter()
        state.stats.requests += 1
        hits = state.index.search(body.message, k=settings.top_k, min_score=settings.min_score)
        if hits:
            state.stats.top_scores.append(hits[0].score)
        sources = [Source(id=h.chunk.id, title=h.chunk.title, score=round(h.score, 3)).model_dump() for h in hits]
        yield ServerSentEvent(data=sources, event="sources")

        if not hits:
            yield ServerSentEvent(
                data="I don't have information about that in Yassine's portfolio. Try asking about his "
                "Gen AI, MLOps or Azure work, his projects, or how to contact him.",
                event="token",
            )
            yield ServerSentEvent(data="", event="done")
            return

        try:
            history = [t.model_dump() for t in body.history]
            async for text in state.answerer.stream(body.message, hits, history):
                yield ServerSentEvent(data=text, event="token")
        except anthropic.RateLimitError:
            state.stats.errors += 1
            yield ServerSentEvent(data="The assistant is busy right now, please try again shortly.", event="error")
        except anthropic.APIError as e:
            state.stats.errors += 1
            log.error("claude_error type=%s", type(e).__name__)
            yield ServerSentEvent(data="The assistant hit an error. Please try again.", event="error")
        except Exception:  # e.g. missing API key / misconfiguration: never crash the stream
            state.stats.errors += 1
            log.exception("chat_failed")
            yield ServerSentEvent(data="The assistant is not configured right now.", event="error")
        finally:
            ms = (time.perf_counter() - started) * 1000
            state.stats.latencies.append(ms)
            log.info("chat_done latency_ms=%.0f hits=%d", ms, len(hits))
        yield ServerSentEvent(data="", event="done")

    return app


app = create_app()
