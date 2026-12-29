from sqlalchemy import URL, create_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings
from app.core.exceptions import ConfigurationError


class Base(DeclarativeBase):
    pass


def database_url() -> URL | str:
    if url := settings.database_url.get_secret_value():
        return url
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
    return create_engine(database_url(), pool_pre_ping=True, hide_parameters=True)
