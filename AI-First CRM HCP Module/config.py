from __future__ import annotations
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    GROQ_API_KEY: str = "your_groq_api_key_here"
    DATABASE_URL: str = "postgresql://postgres:password@localhost:5432/hcp_crm"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
