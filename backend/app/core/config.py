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
    gemini_api_keys: str = ""  # Optional comma-separated list of keys for failover
    gemini_model: str = "gemini-3.5-flash-lite"  # lowest token/quota footprint; high free-tier RPM
    gemini_vision_model: str = "gemini-4-hydrogen"  # preferred when screenshot is attached
    gemini_fallback_models: List[str] = [
        "gemini-3.1-flash-lite",
        "gemini-4-hydrogen",
        "gemini-4-argon",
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
    def all_gemini_keys(self) -> List[str]:
        """Returns deduplicated list of configured server API keys."""
        raw = [k.strip() for k in self.gemini_api_keys.split(",") if k.strip()]
        if self.gemini_api_key.strip():
            raw.insert(0, self.gemini_api_key.strip())
        return list(dict.fromkeys(raw))

    @property
    def has_gemini_key(self) -> bool:
        return len(self.all_gemini_keys) > 0


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
