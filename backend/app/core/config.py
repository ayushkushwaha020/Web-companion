"""
Application configuration — reads from environment variables.
Never hardcode secrets here; use a .env file for local development.
"""

import os
from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Gemini API
    gemini_api_key: str = ""
    gemini_model: str = "gemini-4-hydrogen"  # fast, balanced; swap for gemini-4-carbon for best quality
    gemini_fallback_models: List[str] = [
        "gemini-4-argon",
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
    ]

    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False

    # CORS — the Chrome extension origin format is chrome-extension://<extension-id>
    # Add your production extension ID here when known.
    cors_origins: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "*",  # TODO: Restrict to your extension ID in production
    ]

    # Rate limiting (requests per minute, per IP)
    rate_limit_rpm: int = 60

    @property
    def has_gemini_key(self) -> bool:
        return bool(self.gemini_api_key)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
