import os
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parent.parent
ON_VERCEL = bool(os.getenv("VERCEL"))


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    anthropic_api_key: str | None = None
    # Default per Anthropic guidance; set CLAUDE_MODEL=claude-haiku-5-5 for ~40x lower cost.
    claude_model: str = "claude-opus-5-5"
    claude_effort: str = "low"  # chat Q&A does well at low effort
    max_answer_tokens: int = 1024

    # LLM provider: "groq" (free tier, default) or "anthropic" (needs `pip install anthropic`).
    llm_provider: Literal["groq", "anthropic"] | None = None
    groq_api_key: str | None = None
    groq_model: str = "openai/gpt-oss-120b"
    groq_effort: Literal["low", "medium", "high"] = "low"
    # Free tier: each model has its own daily request quota (100/day). When the main model is
    # rate-limited, the live chat answers with the next model instead of showing an error.
    groq_fallback_models: list[str] = ["qwen/qwen3.8-27b", "openai/gpt-oss-20b"]

    embedding_model: str = "BAAI/bge-small-en-v1.5"
    # On Vercel (VERCEL=1) only /tmp is writable, so the model cache and Chroma index live there.
    embedding_cache_dir: str | None = "/tmp/fastembed" if ON_VERCEL else None
    # Model files shipped with the code (used when present, so no download at startup).
    embedding_model_dir: Path | None = ROOT / "models" / "bge-small-en-v1.5"
    knowledge_dir: Path = ROOT / "knowledge"
    chroma_dir: Path | None = Path("/tmp/chroma") if ON_VERCEL else ROOT / ".chroma"  # None -> in-memory
    chroma_collection: str = "portfolio"
    top_k: int = 6
    min_score: float = 0.30

    allowed_origins: list[str] = [
        "https://ysnbs.github.io",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ]
    rate_limit_per_minute: int = 10
    max_message_chars: int = 500


@lru_cache
def get_settings() -> Settings:
    return Settings()
