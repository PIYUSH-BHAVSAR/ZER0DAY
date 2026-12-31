"""Only run with an explicitly supplied empty, migrated test database."""

import os

import pytest
import sqlalchemy as sa

from app.core.database import postgres_url
from scripts.seed import seed


@pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"),
    reason="requires dedicated migrated test database",
)
def test_seed_transaction():
    engine = sa.create_engine(postgres_url(os.environ["HF_TEST_DATABASE_URL"]))

    def fail_history(conn, cursor, statement, params, context, many):
        if statement.startswith("INSERT INTO hackfusion.historical_grievances"):
            raise RuntimeError("Injected late failure")

    with engine.connect() as conn:
        assert not conn.scalar(sa.text("SELECT count(*) FROM hackfusion.seed_batches"))
    sa.event.listen(engine, "before_cursor_execute", fail_history)
    with pytest.raises(RuntimeError, match="Injected late failure"):
        seed(engine)
    sa.event.remove(engine, "before_cursor_execute", fail_history)
    with engine.connect() as conn:
        for name in (
            "departments",
            "category_policies",
            "policy_versions",
            "seed_batches",
        ):
            assert conn.scalar(sa.text(f"SELECT count(*) FROM hackfusion.{name}")) == 0
    assert seed(engine)[0] == "Imported"
    assert seed(engine)[0] == "Already imported"
    with engine.connect() as conn:
        assert (
            conn.scalar(
                sa.text("SELECT count(*) FROM hackfusion.historical_grievances")
            )
            == 800
        )
        assert conn.scalar(sa.text("SELECT count(*) FROM hackfusion.grievances")) == 0
    engine.dispose()
