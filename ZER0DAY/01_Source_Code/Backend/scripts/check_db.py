"""Verify connectivity, schema revision and vector support without writing."""

from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import text

from app.core.database import make_engine
from scripts.schema import ROOT


def check():
    head = ScriptDirectory.from_config(
        Config(str(ROOT / "alembic.ini"))
    ).get_current_head()
    with make_engine().connect() as conn:
        revision = conn.execute(
            text("SELECT version_num FROM hackfusion.alembic_version")
        ).scalar_one()
        vector = conn.execute(
            text("SELECT extversion FROM pg_extension WHERE extname='vector'")
        ).scalar_one()
        if revision != head:
            raise RuntimeError("Schema does not match migration head")
        print(f"Connected. Schema {revision}, pgvector {vector}")


if __name__ == "__main__":
    check()
