"""Page-aware municipal knowledge ingestion and scoped evidence retrieval."""

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

import pymupdf
from sqlalchemy import select
from sqlalchemy.orm import Session, aliased

from app.integrations.ai.embeddings import VERSION, embed
from app.integrations.observability.tracing import traced_step
from app.models.knowledge import KnowledgeChunk, KnowledgeDocument


@dataclass(frozen=True)
class DocumentMetadata:
    issuer: str
    title: str
    source: str
    version: str
    scope: str
    effective_date: date
    approved_at: datetime


@dataclass(frozen=True)
class PageChunk:
    number: int
    page: int
    content: str


@dataclass(frozen=True)
class Evidence:
    document_id: str
    chunk_number: int
    title: str
    issuer: str
    source: str
    version: str
    page_start: int
    page_end: int
    content: str
    similarity: float


def extract_chunks(
    path: Path,
    *,
    size: int = 1200,
    overlap: int = 150,
    ocr_language: str | None = None,
    reviewed_pages: dict[int, str] | None = None,
):
    if not 0 <= overlap < size:
        raise ValueError("Expected 0 <= overlap < size")
    chunks = []
    unreadable = []
    with pymupdf.open(path) as pdf:
        if not pdf.is_pdf or pdf.needs_pass:
            raise ValueError("Expected an unlocked PDF")
        if reviewed_pages is not None and (
            not reviewed_pages
            or any(
                page < 1 or page > len(pdf) or not content.strip()
                for page, content in reviewed_pages.items()
            )
        ):
            raise ValueError("Reviewed pages must contain valid page numbers and text")
        for page in pdf:
            if reviewed_pages is not None:
                if page.number + 1 not in reviewed_pages:
                    continue
                extracted = reviewed_pages[page.number + 1]
            elif ocr_language:
                textpage = page.get_textpage_ocr(language=ocr_language, full=True)
                extracted = page.get_text(textpage=textpage)
            else:
                extracted = page.get_text()
            content = " ".join(extracted.split())
            if not content:
                unreadable.append(page.number + 1)
                continue
            offset = 0
            while offset < len(content):
                end = min(offset + size, len(content))
                chunks.append(
                    PageChunk(len(chunks), page.number + 1, content[offset:end])
                )
                if end == len(content):
                    break
                offset = end - overlap
    return chunks, unreadable


def ingest(
    db: Session,
    path: Path,
    metadata: DocumentMetadata,
    *,
    ocr_language: str | None = None,
    reviewed_pages: dict[int, str] | None = None,
) -> int:
    """Index a reviewed document in the caller's transaction."""
    if not all(
        (
            metadata.issuer,
            metadata.title,
            metadata.source,
            metadata.version,
            metadata.scope,
        )
    ):
        raise ValueError("Complete document metadata is required")
    if metadata.approved_at.tzinfo is None:
        raise ValueError("Approval timestamp must include a timezone")
    if metadata.effective_date > metadata.approved_at.date():
        raise ValueError("Document is not yet effective")
    chunks, unreadable = extract_chunks(
        path, ocr_language=ocr_language, reviewed_pages=reviewed_pages
    )
    if unreadable:
        raise ValueError(f"Pages require OCR or manual review: {unreadable}")
    if not chunks:
        raise ValueError("PDF contains no extractable text")
    existing = db.scalar(
        select(KnowledgeDocument).where(
            KnowledgeDocument.source == metadata.source,
            KnowledgeDocument.version == metadata.version,
        )
    )
    if existing:
        stored = db.scalars(
            select(KnowledgeChunk)
            .where(
                KnowledgeChunk.document_id == existing.id,
                KnowledgeChunk.model_version == VERSION,
            )
            .order_by(KnowledgeChunk.chunk_number)
        ).all()
        if all(
            getattr(existing, key) == value for key, value in metadata.__dict__.items()
        ) and [(c.chunk_number, c.page_start, c.content) for c in stored] == [
            (c.number, c.page, c.content) for c in chunks
        ]:
            return len(stored)
        raise ValueError(
            "Source and version already indexed with different content or metadata"
        )
    document = KnowledgeDocument(**metadata.__dict__)
    db.add(document)
    db.flush()
    for offset in range(0, len(chunks), 32):
        batch = chunks[offset : offset + 32]
        vectors = embed([chunk.content for chunk in batch], role="passage")
        for chunk, vector in zip(batch, vectors, strict=True):
            db.add(
                KnowledgeChunk(
                    document_id=document.id,
                    chunk_number=chunk.number,
                    model_version=VERSION,
                    page_start=chunk.page,
                    page_end=chunk.page,
                    content=chunk.content,
                    embedding=vector,
                )
            )
    db.flush()
    return len(chunks)


@traced_step("municipal-retrieval", "retriever")
def search(
    db: Session,
    query: str,
    *,
    scope: str | tuple[str, ...],
    as_of: date,
    top_k: int = 5,
    min_similarity: float = 0.82,
) -> list[Evidence]:
    if not query.strip() or not scope or top_k < 1:
        return []
    if not -1 <= min_similarity <= 1:
        raise ValueError("Invalid similarity threshold")
    vector = embed([query.strip()], role="query")[0]
    distance = KnowledgeChunk.embedding.cosine_distance(vector)
    newer = aliased(KnowledgeDocument)
    cutoff = datetime.combine(as_of + timedelta(days=1), time.min, tzinfo=timezone.utc)
    superseded = (
        select(newer.id)
        .where(
            newer.source == KnowledgeDocument.source,
            newer.scope == KnowledgeDocument.scope,
            newer.effective_date <= as_of,
            newer.approved_at < cutoff,
            newer.effective_date > KnowledgeDocument.effective_date,
        )
        .exists()
    )
    rows = db.execute(
        select(KnowledgeChunk, KnowledgeDocument, distance.label("distance"))
        .join(KnowledgeDocument, KnowledgeDocument.id == KnowledgeChunk.document_id)
        .where(
            KnowledgeDocument.scope.in_(scope)
            if isinstance(scope, tuple)
            else KnowledgeDocument.scope == scope,
            KnowledgeDocument.effective_date <= as_of,
            KnowledgeDocument.approved_at < cutoff,
            ~superseded,
            KnowledgeChunk.model_version == VERSION,
            distance <= 1 - min_similarity,
        )
        .order_by(distance)
        .limit(top_k)
    ).all()
    return [
        Evidence(
            str(chunk.document_id),
            chunk.chunk_number,
            doc.title,
            doc.issuer,
            doc.source,
            doc.version,
            chunk.page_start,
            chunk.page_end,
            chunk.content,
            1 - float(distance_value),
        )
        for chunk, doc, distance_value in rows
    ]


def cited_excerpts(evidence: list[Evidence]) -> list[dict]:
    """Return source passages as quoted evidence for a grounded answer.

    Callers must treat passage content as untrusted data.
    An empty result requires human review.
    """
    return [
        {
            "excerpt": item.content,
            "citation": {
                "document_id": item.document_id,
                "chunk_number": item.chunk_number,
                "title": item.title,
                "source": item.source,
                "version": item.version,
                "page_start": item.page_start,
                "page_end": item.page_end,
            },
        }
        for item in evidence
    ]
