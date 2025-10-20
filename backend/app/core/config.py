from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application-level configuration loaded from environment variables."""

    api_prefix: str = "/api"
    data_dir: Path = Path("backend/storage")
    chroma_dir_name: str = "chroma"
    database_file: str = "state.db"

    llm_model: str = "qwen3:1.7b"
    embedding_model: str = "nomic-embed-text:v1.5"
    reranker_model: str = "BAAI/bge-reranker-base"

    retrieval_top_k: int = 20
    reranker_top_n: int = 3

    default_chunk_size: int = 700
    default_chunk_overlap: int = 200

    ingest_default_max_depth: int = 2

    model_config = SettingsConfigDict(env_prefix="APP_", env_file=".env", extra="ignore")

    @property
    def chroma_dir(self) -> Path:
        return self.data_dir / self.chroma_dir_name

    @property
    def database_url(self) -> str:
        db_path = self.data_dir / self.database_file
        return f"sqlite:///{db_path.as_posix()}"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    settings = Settings()
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    settings.chroma_dir.mkdir(parents=True, exist_ok=True)
    return settings
