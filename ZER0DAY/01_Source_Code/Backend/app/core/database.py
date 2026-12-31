from sqlalchemy import URL, MetaData, create_engine, make_url
from sqlalchemy.exc import ArgumentError
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings
from app.core.exceptions import ConfigurationError


class Base(DeclarativeBase):
    metadata = MetaData(schema="hackfusion")


def postgres_url(value: str) -> URL:
    try:
        url = make_url(value)
        port = url.port
    except (ValueError, TypeError, ArgumentError):
        raise ConfigurationError("Invalid DATABASE_URL") from None
    if (
        url.drivername not in {"postgres", "postgresql", "postgresql+psycopg"}
        or not url.host
        or not url.database
    ):
        raise ConfigurationError("Expected a PostgreSQL connection URI")
    url = url.set(drivername="postgresql+psycopg")
    if url.host.lower().endswith((".supabase.co", ".supabase.com")):
        if port == 6543:
            raise ConfigurationError("Use Supabase direct or session mode on port 5432")
        if url.query.get("sslmode") not in {"require", "verify-ca", "verify-full"}:
            url = url.update_query_dict({"sslmode": "require"})
    return url


def database_url() -> URL:
    if url := settings.database_url.get_secret_value():
        return postgres_url(url)
    password = settings.postgres_password.get_secret_value()
    if not password:
        raise ConfigurationError(
            "Set POSTGRES_PASSWORD or DATABASE_URL before accessing PostgreSQL"
        )
    return URL.create(
        "postgresql+psycopg",
        username=settings.postgres_user,
        password=password,
        host=settings.db_host,
        port=settings.db_port,
        database=settings.postgres_db,
    )


def make_engine():
    return create_engine(
        database_url(),
        pool_size=3,
        max_overflow=2,
        pool_pre_ping=True,
        hide_parameters=True,
    )
