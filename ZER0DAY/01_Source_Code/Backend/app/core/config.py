from datetime import datetime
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
    supabase_url: str = ""
    supabase_publishable_key: SecretStr = SecretStr("")
    supabase_secret_key: SecretStr = SecretStr("")
    gemini_api_key: SecretStr = SecretStr("")
    google_maps_api_key: SecretStr = SecretStr("")
    gemini_model: str = "gemini-3.5-flash-lite"
    groq_api_key: SecretStr = SecretStr("")
    groq_model: str = "openai/gpt-oss-120b"
    sarvam_api_key: SecretStr = SecretStr("")
    sarvam_ivr_api_token: SecretStr = SecretStr("")
    sarvam_stt_model: str = "saaras:v4"
    sarvam_tts_model: str = "bulbul:v4-flash"
    sarvam_tts_speaker: str = ""
    whatsapp_provider: str = ""
    whatsapp_token: SecretStr = SecretStr("")
    whatsapp_phone_number_id: str = ""
    whatsapp_business_account_id: str = ""
    whatsapp_app_secret: SecretStr = SecretStr("")
    whatsapp_verify_token: SecretStr = SecretStr("")
    whatsapp_webhook_secret: SecretStr = SecretStr("")
    whatsapp_graph_version: str = "v27.0"
    whatsapp_display_number: str = ""
    whatsapp_case_updates_only: bool = False
    whatsapp_templates: str = "{}"
    whatsapp_live_since: datetime | None = None
    whatsapp_webhook_test_mode: bool = False
    smtp_host: str = "smtp-relay.brevo.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: SecretStr = SecretStr("")
    smtp_from_email: str = ""
    smtp_use_tls: bool = True
    channel_simulators_enabled: bool = False
    intake_upload_dir: Path = Path(__file__).resolve().parents[2] / "uploads"
    observability_enabled: bool = False
    langfuse_public_key: SecretStr = SecretStr("")
    langfuse_secret_key: SecretStr = SecretStr("")
    langfuse_base_url: str = "https://cloud.langfuse.com"
    db_host: str = "localhost"
    db_port: int = 5432
    postgres_user: str = "hackfusion"
    postgres_db: str = "hackfusion"
    postgres_password: SecretStr = SecretStr("")


settings = Settings()
