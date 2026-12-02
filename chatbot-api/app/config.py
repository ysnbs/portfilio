from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    anthropic_api_key: str | None = None
    # Default per Anthropic guidance; set CLAUDE_MODEL=claude-haiku-5-5 for ~40x lower cost.
    claude_model: str = "claude-opus-5-5"
    claude_effort: str = "low"  # chat Q&A does well at low effort
    max_answer_tokens: int = 1024

    embedding_model: str = "BAAI/bge-small-en-v1.5"
    embedding_cache_dir: str | None = None
    knowledge_dir: Path = ROOT / "knowledge"
    chroma_dir: Path | None = ROOT / ".chroma"  # None -> in-memory Chroma client
    chroma_collection: str = "portfolio"
    top_k: int = 4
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
