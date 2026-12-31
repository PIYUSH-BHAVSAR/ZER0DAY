"""Embed historical grievances and populate historical_embeddings.

Usage (from backend/):
    .venv/Scripts/python -m scripts.reindex_history

Idempotent: already-embedded rows under the current model version are skipped.
Run once after a fresh seed import, and again only if the embedding model changes.
"""

from app.core.database import make_engine
from app.rag.historical.ingest import ingest
from sqlalchemy.orm import Session

if __name__ == "__main__":
    engine = make_engine()
    with Session(engine) as db:
        result = ingest(db)
    print(
        f"total={result['total']}  "
        f"inserted={result['inserted']}  "
        f"skipped={result['skipped']}"
    )
