import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite+aiosqlite:///./adst.db"
    UPLOAD_DIR: str = "uploads"
    
    GROQ_API_KEY: str | None = None
    GEMINI_API_KEY: str | None = None
    
    DEFAULT_LLM_PROVIDER: str = "groq"

    FRONTEND_URLS: str = "http://localhost:3000"

    @property
    def frontend_urls(self) -> list[str]:
        return [
            url.strip()
            for url in self.FRONTEND_URLS.split(",")
            if url.strip()
        ]
    
    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)