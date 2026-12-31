import sqlalchemy as sa

from app.core.database import Base


class Incident(Base):
    __tablename__ = "incidents"
    __table_args__ = (
        sa.Index("incident_candidates", "category_id", "locality", "opened_at"),
    )
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    category_id = sa.Column(sa.Text, nullable=False)
    locality = sa.Column(sa.Text, nullable=False)
    opened_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
    closed_at = sa.Column(sa.DateTime(timezone=True))
    previous_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.incidents.id"))
