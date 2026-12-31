"""Cosine-similarity search over historical grievance embeddings.

Call search() after ingest() has populated historical_embeddings.
Never returns complaint_text — that field is not safe to surface outside
the original intake context. Use grievance_id as a citation reference.
"""

from dataclasses import dataclass
from datetime import date

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.integrations.ai.embeddings import VERSION, embed
from app.integrations.observability.tracing import traced_step
from app.models.history import HistoricalEmbedding, HistoricalGrievance

DEFAULT_TOP_K = 5
DEFAULT_MIN_SIMILARITY = 0.82


def resolution_durations(
    db: Session, *, category_id: str | None = None, department_id: str | None = None
) -> tuple[int, float | None]:
    """Count and mean elapsed days for non-sensitive completed historical cases."""
    days = HistoricalGrievance.resolution_date - HistoricalGrievance.submission_date
    stmt = select(func.count(), func.avg(days)).select_from(HistoricalGrievance).where(
        HistoricalGrievance.status.in_(["Resolved", "Closed"]),
        HistoricalGrievance.resolution_date.is_not(None),
        days >= 0,
        HistoricalGrievance.sensitive.is_(False),
        HistoricalGrievance.identity_hiding.is_(False),
    )
    if category_id:
        stmt = stmt.where(HistoricalGrievance.category_id == category_id)
    if department_id:
        stmt = stmt.where(HistoricalGrievance.department_id == department_id)
    count, average = db.execute(stmt).one()
    return int(count), float(average) if average is not None else None


@dataclass(frozen=True)
class HistoricalResult:
    grievance_id: str
    similarity_score: float          # cosine similarity [0, 1]; not a probability
    category_id: str
    category: str
    subcategory: str
    department_id: str
    broad_location_taluka: str
    broad_location_locality: str
    status: str
    resolution_text: str | None      # None for unresolved cases
    citizen_feedback: str
    resolution_actor: str
    sensitive: bool
    identity_hiding: bool
    submission_date: date
    resolution_date: date | None
    data_origin: str
    relevance: str


def officer_guidance(results: list[HistoricalResult]) -> list[str]:
    """Build review suggestions without treating historical free text as commands."""
    return [
        (
            f"Review {result.grievance_id} with department {result.department_id} "
            f"for the recorded {result.category} resolution; confirm applicability "
            "before taking action."
        )
        for result in results
        if result.status in {"Resolved", "Closed"}
        and result.resolution_date
        and result.resolution_text
        and not result.sensitive
        and not result.identity_hiding
    ]


@traced_step("historical-retrieval", "retriever")
def search(
    db: Session,
    query_text: str,
    *,
    top_k: int = DEFAULT_TOP_K,
    category_id: str | None = None,
    department_id: str | None = None,
    locality: str | None = None,
    status: str | None = None,
    min_similarity: float = DEFAULT_MIN_SIMILARITY,
    sensitive_allowed: bool = False,
) -> list[HistoricalResult]:
    """Return up to top_k historically similar grievances.

    Args:
        db: SQLAlchemy session.
        query_text: Incoming complaint description from the confirmed draft.
        top_k: Maximum number of results (default 5).
        category_id: Narrow search to this category when the Decision Agent
                     has a candidate classification. None searches all.
        sensitive_allowed: If False (default), exclude sensitive and
                           identity_hiding rows from results.

    Returns:
        List of HistoricalResult ordered by descending similarity.
        similarity_score is cosine similarity, not a calibrated probability.
    """
    if not query_text or not query_text.strip():
        return []
    if top_k < 1:
        return []
    if not -1 <= min_similarity <= 1:
        raise ValueError("min_similarity must be between -1 and 1")

    # Embed the query with role="query" as required by E5-small instruction format.
    query_vector = embed([query_text.strip()], role="query")[0]

    # Build the base join: embeddings → grievances (filtered by model version).
    stmt = (
        select(
            HistoricalGrievance.grievance_id,
            HistoricalGrievance.category_id,
            HistoricalGrievance.category,
            HistoricalGrievance.subcategory,
            HistoricalGrievance.department_id,
            HistoricalGrievance.broad_location_taluka,
            HistoricalGrievance.broad_location_locality,
            HistoricalGrievance.status,
            HistoricalGrievance.resolution_text,
            HistoricalGrievance.citizen_feedback,
            HistoricalGrievance.resolution_actor,
            HistoricalGrievance.sensitive,
            HistoricalGrievance.identity_hiding,
            HistoricalGrievance.submission_date,
            HistoricalGrievance.resolution_date,
            HistoricalGrievance.data_origin,
            # pgvector <=> is cosine distance; 1 - distance = similarity.
            (1 - HistoricalEmbedding.embedding.cosine_distance(query_vector)).label(
                "similarity_score"
            ),
        )
        .join(
            HistoricalEmbedding,
            HistoricalEmbedding.grievance_id == HistoricalGrievance.grievance_id,
        )
        .where(HistoricalEmbedding.model_version == VERSION)
        .where(HistoricalEmbedding.embedding.cosine_distance(query_vector) <= 1 - min_similarity)
        .order_by(text("similarity_score DESC"))
        .limit(top_k)
    )

    if not sensitive_allowed:
        stmt = stmt.where(
            HistoricalGrievance.sensitive.is_(False),
            HistoricalGrievance.identity_hiding.is_(False),
        )

    if category_id:
        stmt = stmt.where(HistoricalGrievance.category_id == category_id)
    if department_id:
        stmt = stmt.where(HistoricalGrievance.department_id == department_id)
    if locality:
        stmt = stmt.where(HistoricalGrievance.broad_location_locality == locality)
    if status:
        stmt = stmt.where(HistoricalGrievance.status == status)

    rows = db.execute(stmt).all()

    return [
        HistoricalResult(
            grievance_id=row.grievance_id,
            similarity_score=float(row._mapping["similarity_score"]),
            category_id=row.category_id,
            category=row.category,
            subcategory=row.subcategory,
            department_id=row.department_id,
            broad_location_taluka=row.broad_location_taluka,
            broad_location_locality=row.broad_location_locality,
            status=row.status,
            resolution_text=row.resolution_text,
            citizen_feedback=row.citizen_feedback,
            resolution_actor=row.resolution_actor,
            sensitive=row.sensitive,
            identity_hiding=row.identity_hiding,
            submission_date=row.submission_date,
            resolution_date=row.resolution_date,
            data_origin=row.data_origin,
            relevance=(
                "Same category; compare the recorded resolution with the current report."
                if category_id and row.status in {"Resolved", "Closed"} and row.resolution_date
                else "Similar complaint; use as context for officer review."
            ),
        )
        for row in rows
    ]
