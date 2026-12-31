"""Embed historical complaint texts and upsert into historical_embeddings.

Idempotent: rows already present under the current model version are skipped.
Run via scripts/reindex_history.py or call ingest(db) directly.
"""

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.integrations.ai.embeddings import VERSION, embed
from app.models.history import HistoricalEmbedding, HistoricalGrievance

BATCH = 32


def ingest(db: Session) -> dict[str, int]:
    """Embed all unindexed historical grievances under the current model version.

    Returns counts: {"total": int, "inserted": int, "skipped": int}.
    """
    # Load all grievance IDs and their complaint texts.
    rows = db.execute(
        select(HistoricalGrievance.grievance_id, HistoricalGrievance.complaint_text)
        .order_by(HistoricalGrievance.grievance_id)
    ).all()

    if not rows:
        return {"total": 0, "inserted": 0, "skipped": 0}

    all_ids = [r.grievance_id for r in rows]

    # Find which IDs already have an embedding under this model version.
    existing = set(
        db.scalars(
            select(HistoricalEmbedding.grievance_id).where(
                HistoricalEmbedding.model_version == VERSION,
                HistoricalEmbedding.grievance_id.in_(all_ids),
            )
        ).all()
    )

    pending = [(r.grievance_id, r.complaint_text) for r in rows if r.grievance_id not in existing]
    inserted = 0

    for offset in range(0, len(pending), BATCH):
        chunk = pending[offset : offset + BATCH]
        ids = [item[0] for item in chunk]
        texts = [item[1] for item in chunk]

        vectors = embed(texts, role="passage")

        result = db.execute(
            insert(HistoricalEmbedding).on_conflict_do_nothing(
                index_elements=["grievance_id", "model_version"]
            ).returning(HistoricalEmbedding.grievance_id),
            [
                {"grievance_id": gid, "model_version": VERSION, "embedding": vec}
                for gid, vec in zip(ids, vectors)
            ],
        )
        inserted += len(result.scalars().all())

    db.commit()
    return {"total": len(rows), "inserted": inserted, "skipped": len(rows) - inserted}
