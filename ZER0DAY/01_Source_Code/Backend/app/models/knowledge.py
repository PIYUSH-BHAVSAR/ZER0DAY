import sqlalchemy as sa
from pgvector.sqlalchemy import Vector

from app.core.database import Base


class KnowledgeDocument(Base):
    __tablename__ = "knowledge_documents"
    __table_args__ = (sa.UniqueConstraint("source", "version"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    issuer = sa.Column(sa.Text, nullable=False)
    title = sa.Column(sa.Text, nullable=False)
    source = sa.Column(sa.Text, nullable=False)
    version = sa.Column(sa.Text, nullable=False)
    scope = sa.Column(sa.Text, nullable=False)
    effective_date = sa.Column(sa.Date, nullable=False)
    approved_at = sa.Column(sa.DateTime(timezone=True), nullable=False)


class KnowledgeChunk(Base):
    __tablename__ = "knowledge_chunks"
    __table_args__ = (sa.CheckConstraint("page_start > 0 AND page_end >= page_start"),)
    document_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.knowledge_documents.id"), primary_key=True
    )
    chunk_number = sa.Column(sa.Integer, primary_key=True)
    model_version = sa.Column(sa.Text, primary_key=True)
    page_start = sa.Column(sa.Integer, nullable=False)
    page_end = sa.Column(sa.Integer, nullable=False)
    content = sa.Column(sa.Text, nullable=False)
    embedding = sa.Column(Vector(384), nullable=False)
