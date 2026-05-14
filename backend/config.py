"""
Application configuration — reads from .env file.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache
import os


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # LLM
    gemini_api_key: str = ""
    huggingface_api_key: str = ""

    # Firebase
    firebase_credentials_path: str = "./firebase-service-account.json"

    # CORS  – comma-separated list or "*"
    cors_origins: str = "*"

    # Directories
    upload_dir: str = "./uploads"
    static_dir: str = "./static"
    precomputed_dir: str = "./precomputed"
    data_dir: str = "./data"

    # Limits
    max_upload_mb: int = 100
    code_exec_timeout: int = 180

    @property
    def cors_origins_list(self) -> list[str]:
        if self.cors_origins.strip() == "*":
            return ["*"]
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

# ─── Ensure directories exist ────────────────────────────────────────
for _dir in [
    settings.upload_dir,
    settings.static_dir,
    os.path.join(settings.static_dir, "graphs"),
    os.path.join(settings.static_dir, "cleaned"),
    settings.precomputed_dir,
    os.path.join(settings.precomputed_dir, "graphs"),
    settings.data_dir,
]:
    os.makedirs(_dir, exist_ok=True)
