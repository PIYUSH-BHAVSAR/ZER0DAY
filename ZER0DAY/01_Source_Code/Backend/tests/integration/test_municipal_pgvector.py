"""Run only against a dedicated migrated PostgreSQL test database."""

import os
from datetime import date, datetime, timezone
from uuid import uuid4

import pymupdf
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.database import postgres_url
from app.rag.municipal.pipeline import DocumentMetadata, ingest, search

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires a dedicated migrated test database"
)


def test_municipal_ingest_and_scoped_retrieval(tmp_path):
    path = tmp_path / "synthetic.pdf"
    with pymupdf.open() as pdf:
        pdf.new_page().insert_text((50, 50), "Synthetic test: water applications are reviewed at the service desk.")
        pdf.save(path)
    scope = f"synthetic-test:{uuid4()}"
    now = datetime.now(timezone.utc)
    metadata = DocumentMetadata(
        issuer="Synthetic test", title="Synthetic water guide",
        source=f"synthetic:{uuid4()}", version="1", scope=scope,
        effective_date=date.today(), approved_at=now,
    )
    engine = create_engine(postgres_url(os.environ["HF_TEST_DATABASE_URL"]))
    try:
        with Session(engine) as db:
            try:
                assert ingest(db, path, metadata) == 1
                assert ingest(db, path, metadata) == 1
                results = search(
                    db, "water applications service desk", scope=scope,
                    as_of=date.today(), min_similarity=-1,
                )
                assert len(results) == 1
                assert results[0].page_start == 1
                for query in (
                    "पानी के आवेदन की समीक्षा कहाँ होती है?",
                    "पाण्याच्या अर्जाची तपासणी कुठे होते?",
                ):
                    translated = search(db, query, scope=scope, as_of=date.today())
                    assert translated
                    assert translated[0].document_id == results[0].document_id
                assert not search(db, "water", scope=f"{scope}:other", as_of=date.today())
            finally:
                db.rollback()
    finally:
        engine.dispose()
