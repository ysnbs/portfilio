"""API tests with a fake embedder and fake LLM, so no model download or API key is needed."""

import hashlib
import json

import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.rag import Chunk, VectorIndex, load_chunks


class HashEmbedder:
    """Bag-of-words hashing embedder: deterministic, good enough for keyword-ish retrieval."""

    def embed(self, texts):
        out = np.zeros((len(texts), 256), dtype=np.float32)
        for i, t in enumerate(texts):
            for w in t.lower().split():
                w = "".join(ch for ch in w if ch.isalnum())
                if len(w) > 2:
                    out[i, int(hashlib.md5(w.encode()).hexdigest(), 16) % 256] += 1
        return out


class FakeAnswerer:
    def __init__(self):
        self.calls = []

    async def stream(self, question, hits, history):
        self.calls.append((question, [h.chunk.id for h in hits]))
        for part in ["Yassine ", "has ", "NVIDIA certificates."]:
            yield part


def parse_sse(text: str):
    events = []
    for block in text.strip().split("\n\n"):
        ev, data = "message", ""
        for line in block.splitlines():
            if line.startswith("event:"):
                ev = line[6:].strip()
            elif line.startswith("data:"):
                data += line[5:].strip()
        events.append((ev, json.loads(data) if data else ""))
    return events


@pytest.fixture
def client():
    settings = Settings(rate_limit_per_minute=3, min_score=0.05)
    chunks = load_chunks(settings.knowledge_dir)
    index = VectorIndex(chunks, HashEmbedder(), collection="test-api")
    app = create_app(index=index, answerer=FakeAnswerer(), settings=settings)
    with TestClient(app) as c:
        yield c


def test_knowledge_base_loads():
    chunks = load_chunks(Settings().knowledge_dir)
    ids = {c.id for c in chunks}
    assert len(chunks) > 20
    assert "certifications#nvidia-certificates" in ids
    assert "assistant#deployment-on-vercel-and-azure-ready" in ids
    for f in ("profile", "expertise", "projects", "contributions", "certifications", "skills"):
        assert f"{f}#intro" in ids, f"missing overview chunk {f}#intro"


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
    assert r.json()["chunks"] > 20


def test_chat_streams_sources_then_tokens(client):
    r = client.post("/chat", json={"message": "Which NVIDIA certificates does he have?"})
    assert r.status_code == 200
    events = parse_sse(r.text)
    kinds = [e for e, _ in events]
    assert kinds[0] == "sources"
    assert events[0][1], "expected retrieved sources"
    assert "token" in kinds and kinds[-1] == "done"
    assert "".join(d for e, d in events if e == "token") == "Yassine has NVIDIA certificates."


def test_rejects_long_message(client):
    r = client.post("/chat", json={"message": "x" * 501})
    assert r.status_code == 422


def test_rate_limit(client):
    for _ in range(3):
        assert client.post("/chat", json={"message": "skills"}).status_code == 200
    assert client.post("/chat", json={"message": "skills"}).status_code == 429


def test_cors_blocks_unknown_origin(client):
    r = client.options("/chat", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"})
    assert r.headers.get("access-control-allow-origin") is None
    ok = client.options("/chat", headers={"Origin": "https://ysnbs.github.io", "Access-Control-Request-Method": "POST"})
    assert ok.headers.get("access-control-allow-origin") == "https://ysnbs.github.io"


def test_vector_index_ranks_relevant_chunk_first():
    chunks = [Chunk("a", "A", "azure container apps bicep"), Chunk("b", "B", "power bi dax dashboards")]
    idx = VectorIndex(chunks, HashEmbedder(), collection="test-rank")
    hits = idx.search("dax dashboards", k=2)
    assert hits[0].chunk.id == "b"
    assert hits[0].score > hits[1].score


class CountingEmbedder(HashEmbedder):
    def __init__(self):
        self.texts_embedded = 0

    def embed(self, texts):
        self.texts_embedded += len(texts)
        return super().embed(texts)


def test_persistent_index_reused_and_rebuilt_on_change(tmp_path):
    chunks = [Chunk("a", "A", "azure container apps bicep"), Chunk("b", "B", "power bi dax dashboards")]

    first = CountingEmbedder()
    assert VectorIndex(chunks, first, persist_dir=tmp_path, collection="test-persist").rebuilt
    assert first.texts_embedded == 2

    second = CountingEmbedder()
    idx = VectorIndex(chunks, second, persist_dir=tmp_path, collection="test-persist")
    assert not idx.rebuilt and second.texts_embedded == 0
    assert idx.search("dax dashboards", k=1)[0].chunk.id == "b"

    changed = [*chunks, Chunk("c", "C", "mlflow tracking experiments")]
    third = CountingEmbedder()
    idx = VectorIndex(changed, third, persist_dir=tmp_path, collection="test-persist")
    assert idx.rebuilt and third.texts_embedded == 3
    assert idx.search("mlflow experiments", k=1)[0].chunk.id == "c"


def _settings(**kw):
    return Settings(_env_file=None, groq_api_key=None, anthropic_api_key=None, llm_provider=None, **kw)


def test_provider_resolution():
    from app.llm import ClaudeAnswerer, GroqAnswerer, has_llm_key, make_answerer, resolve_provider

    assert resolve_provider(_settings()) == "groq"
    assert not has_llm_key(_settings())
    groq = Settings(_env_file=None, groq_api_key="gsk_test", anthropic_api_key="sk-test", llm_provider=None)
    assert resolve_provider(groq) == "groq" and has_llm_key(groq)
    assert isinstance(make_answerer(groq), GroqAnswerer)
    forced = Settings(_env_file=None, groq_api_key="gsk_test", anthropic_api_key="sk-test", llm_provider="anthropic")
    assert isinstance(make_answerer(forced), ClaudeAnswerer)


def test_groq_answerer_streams_text():
    import asyncio
    from types import SimpleNamespace as NS

    from app.llm import GroqAnswerer

    def chunk(text, finish=None):
        return NS(choices=[NS(delta=NS(content=text), finish_reason=finish)])

    class FakeCompletions:
        def __init__(self):
            self.kwargs = None

        async def create(self, **kwargs):
            self.kwargs = kwargs

            async def gen():
                for c in [chunk("Yassine "), chunk(None), chunk("knows Azure.", "stop")]:
                    yield c

            return gen()

    answerer = GroqAnswerer("gsk_test", "openai/gpt-oss-120b", "low", 256)
    fake = FakeCompletions()
    answerer.client = NS(chat=NS(completions=fake))
    hits = [VectorIndex([Chunk("a", "A", "azure")], HashEmbedder(), collection="test-groq").search("azure")[0]]

    text = asyncio.run(answerer.complete("Azure?", hits))
    assert text == "Yassine knows Azure."
    assert fake.kwargs["stream"] is True and fake.kwargs["reasoning_effort"] == "low"
    assert fake.kwargs["messages"][0]["role"] == "system"


def test_groq_falls_back_when_model_is_rate_limited():
    import asyncio
    from types import SimpleNamespace as NS

    import httpx
    import openai

    from app.llm import GroqAnswerer

    class FakeCompletions:
        def __init__(self):
            self.models = []

        async def create(self, **kwargs):
            self.models.append(kwargs["model"])
            if kwargs["model"] == "main":  # daily quota used up
                resp = httpx.Response(429, request=httpx.Request("POST", "https://api.groq.com"))
                raise openai.RateLimitError("rate limited", response=resp, body=None)

            async def gen():
                yield NS(choices=[NS(delta=NS(content="From backup."), finish_reason="stop")])

            return gen()

    answerer = GroqAnswerer("gsk_test", "main", "low", 256, fallbacks=("backup",))
    fake = FakeCompletions()
    answerer.client = NS(chat=NS(completions=fake))
    hits = [VectorIndex([Chunk("a", "A", "azure")], HashEmbedder(), collection="test-fallback").search("azure")[0]]

    assert asyncio.run(answerer.complete("Azure?", hits)) == "From backup."
    assert fake.models == ["main", "backup"]

    # Without fallbacks (the eval), the rate limit is raised as before.
    solo = GroqAnswerer("gsk_test", "main", "low", 256)
    solo.client = NS(chat=NS(completions=FakeCompletions()))
    with pytest.raises(openai.RateLimitError):
        asyncio.run(solo.complete("Azure?", hits))


def test_dependencies_in_sync():
    """Vercel installs from pyproject.toml, Docker/CI from requirements.txt: both must list the same deps."""
    import tomllib
    from pathlib import Path

    root = Path(__file__).resolve().parent.parent
    pyproject = set(tomllib.loads((root / "pyproject.toml").read_text())["project"]["dependencies"])
    lines = (root / "requirements.txt").read_text().splitlines()
    requirements = {ln.strip() for ln in lines if ln.strip() and not ln.startswith("#")}
    assert pyproject == requirements


def test_overview_ids_for_list_and_summary_questions():
    from app.rag import overview_ids

    assert overview_ids("Give me his projects") == ["projects#intro"]
    assert overview_ids("Summarize his skills") == ["skills#intro"]
    assert overview_ids("List all his certifications") == ["certifications#intro"]
    assert overview_ids("Tell me everything about Yassine") == ["profile#intro"]
    assert overview_ids("Donne-moi la liste de tous ses projets") == ["projects#intro"]
    for detail in ("What is ytcli?", "Does he know LangChain?", "How can I hire Yassine?"):
        assert overview_ids(detail) == [], detail


def test_search_always_includes_requested_overview():
    chunks = [
        Chunk("projects#intro", "Projects overview", "overview list"),
        *[Chunk(f"projects#p{i}", f"P{i}", f"projects build tool {i}") for i in range(6)],
    ]
    idx = VectorIndex(chunks, HashEmbedder(), collection="test-overview")
    hits = idx.search("Give me his projects", k=4)
    assert hits[0].chunk.id == "projects#intro" and len(hits) == 4
    assert "projects#intro" not in [h.chunk.id for h in idx.search("What is tool 3?", k=4)][:1]
