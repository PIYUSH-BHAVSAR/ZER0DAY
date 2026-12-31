"""Requires a dedicated migrated and seeded PostgreSQL/pgvector test database."""

import os

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.database import postgres_url
from app.models.history import HistoricalGrievance
from app.rag.historical import ingest, resolution_durations, search

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires a dedicated seeded test database"
)


def test_historical_index_and_retrieval():
    engine = create_engine(postgres_url(os.environ["HF_TEST_DATABASE_URL"]))
    try:
        with engine.connect() as connection:
            transaction = connection.begin()
            try:
                with Session(connection, join_transaction_mode="create_savepoint") as db:
                    case = db.scalar(
                        select(HistoricalGrievance)
                        .where(
                            HistoricalGrievance.sensitive.is_(False),
                            HistoricalGrievance.identity_hiding.is_(False),
                        )
                        .limit(1)
                    )
                    assert case is not None, "Seed historical cases before running this test"
                    ingest(db)
                    assert ingest(db)["inserted"] == 0
                    results = search(db, case.complaint_text, category_id=case.category_id)
                    assert results
                    assert all(result.category_id == case.category_id for result in results)
                    assert all(not result.sensitive and not result.identity_hiding for result in results)
                    assert all(
                        left.similarity_score >= right.similarity_score
                        for left, right in zip(results, results[1:])
                    )
                    count, average = resolution_durations(db, category_id=case.category_id)
                    assert count >= 0
                    assert average is None or average >= 0
            finally:
                transaction.rollback()
    finally:
        engine.dispose()
