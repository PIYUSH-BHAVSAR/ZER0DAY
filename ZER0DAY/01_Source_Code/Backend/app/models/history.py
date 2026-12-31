import sqlalchemy as sa
from pgvector.sqlalchemy import Vector

from app.core.database import Base


class HistoricalGrievance(Base):
    __tablename__ = "historical_grievances"
    __table_args__ = (
        sa.ForeignKeyConstraint(
            ["version_id", "category_id"],
            [
                "hackfusion.category_policies.version_id",
                "hackfusion.category_policies.category_id",
            ],
        ),
        sa.CheckConstraint("sla_days > 0 AND resolution_date >= submission_date"),
        sa.CheckConstraint("NOT (ai_auto_closed AND (sensitive OR identity_hiding))"),
        sa.Index("history_category_date", "category_id", "submission_date"),
        sa.Index("history_department", "department_id"),
    )
    version_id = sa.Column(sa.Uuid, nullable=False)
    batch_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.seed_batches.id"), nullable=False
    )
    grievance_id = sa.Column(sa.Text, primary_key=True)
    complaint_text = sa.Column(sa.Text, nullable=False)
    category_id = sa.Column(sa.Text, nullable=False)
    category = sa.Column(sa.Text, nullable=False)
    subcategory = sa.Column(sa.Text, nullable=False)
    department_id = sa.Column(
        sa.Text, sa.ForeignKey("hackfusion.departments.department_id"), nullable=False
    )
    broad_location_taluka = sa.Column(sa.Text, nullable=False)
    broad_location_locality = sa.Column(sa.Text, nullable=False)
    submission_date = sa.Column(sa.Date, nullable=False)
    resolution_date = sa.Column(sa.Date)
    status = sa.Column(sa.Text, nullable=False)
    resolution_text = sa.Column(sa.Text)
    citizen_feedback = sa.Column(sa.Text, nullable=False)
    priority = sa.Column(sa.Text, nullable=False)
    sla_days = sa.Column(sa.Integer, nullable=False)
    sensitive = sa.Column(sa.Boolean, nullable=False)
    identity_hiding = sa.Column(sa.Boolean, nullable=False)
    resolution_actor = sa.Column(sa.Text, nullable=False)
    ai_auto_closed = sa.Column(sa.Boolean, nullable=False)
    data_origin = sa.Column(sa.Text, nullable=False)


class HistoricalEmbedding(Base):
    __tablename__ = "historical_embeddings"
    grievance_id = sa.Column(
        sa.Text,
        sa.ForeignKey("hackfusion.historical_grievances.grievance_id"),
        primary_key=True,
    )
    model_version = sa.Column(sa.Text, primary_key=True)
    embedding = sa.Column(Vector(384), nullable=False)
