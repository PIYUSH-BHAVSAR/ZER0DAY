import sqlalchemy as sa
from pgvector.sqlalchemy import Vector
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class Grievance(Base):
    __tablename__ = "grievances"
    __table_args__ = (
        sa.ForeignKeyConstraint(
            ["version_id", "category_id"],
            [
                "hackfusion.category_policies.version_id",
                "hackfusion.category_policies.category_id",
            ],
        ),
        sa.ForeignKeyConstraint(
            ["original_version_id", "original_category_id"],
            [
                "hackfusion.category_policies.version_id",
                "hackfusion.category_policies.category_id",
            ],
        ),
        sa.ForeignKeyConstraint(
            ["session_id", "citizen_id"],
            [
                "hackfusion.conversation_sessions.id",
                "hackfusion.conversation_sessions.citizen_id",
            ],
        ),
        sa.UniqueConstraint("session_id"),
        sa.UniqueConstraint("reference"),
        sa.UniqueConstraint("citizen_id", "client_submission_id"),
        sa.Index("citizen_history", "citizen_id", "submitted_at"),
        sa.Index("grievance_due", "status", "due_at"),
        sa.Index("incident_reports", "incident_id"),
    )
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    reference = sa.Column(sa.Text, nullable=False)
    citizen_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.users.id"), nullable=False
    )
    session_id = sa.Column(sa.Uuid, nullable=False)
    client_submission_id = sa.Column(sa.Uuid, nullable=False)
    payload_hash = sa.Column(sa.Text, nullable=False)
    incident_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.incidents.id"))
    version_id = sa.Column(sa.Uuid, nullable=False)
    category_id = sa.Column(sa.Text, nullable=False)
    original_version_id = sa.Column(sa.Uuid, nullable=False)
    original_category_id = sa.Column(sa.Text, nullable=False)
    facts = sa.Column(JSONB, nullable=False)
    priority = sa.Column(sa.Text, nullable=False)
    priority_inputs = sa.Column(JSONB, nullable=False)
    status = sa.Column(sa.Text, nullable=False)
    submitted_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
    baseline_due_at = sa.Column(sa.DateTime(timezone=True), nullable=False)
    due_at = sa.Column(sa.DateTime(timezone=True), nullable=False)
    escalation_level = sa.Column(sa.Integer, nullable=False)
    owner_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"))
    revision = sa.Column(sa.Integer, nullable=False)


class GrievanceEmbedding(Base):
    __tablename__ = "grievance_embeddings"
    grievance_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.grievances.id"), primary_key=True
    )
    model_version = sa.Column(sa.Text, primary_key=True)
    embedding = sa.Column(Vector(384), nullable=False)


class Review(Base):
    __tablename__ = "review_queue"
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    grievance_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.grievances.id"), nullable=False
    )
    reason = sa.Column(sa.Text, nullable=False)
    status = sa.Column(sa.Text, nullable=False)
    reviewer_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"))
    created_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
