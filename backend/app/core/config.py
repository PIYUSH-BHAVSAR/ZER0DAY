from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[3] / ".env", extra="ignore"
    )
    app_env: str = "development"
    cors_origins: str = ""
    demo_mode: bool = False
    mock_integrations: bool = True
    database_url: SecretStr = SecretStr("")
    db_host: str = "localhost"
    db_port: int = 5432
    postgres_user: str = "hackfusion"
    postgres_db: str = "hackfusion"
    postgres_password: SecretStr = SecretStr("")


settings = Settings()
