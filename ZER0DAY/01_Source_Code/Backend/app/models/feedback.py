import sqlalchemy as sa

from app.core.database import Base


class Feedback(Base):
    __tablename__ = "feedback"
    __table_args__ = (sa.UniqueConstraint("event_key"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    grievance_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.grievances.id"), nullable=False
    )
    event_key = sa.Column(sa.Text, nullable=False)
    decision = sa.Column(sa.Text, nullable=False)
    comment = sa.Column(sa.Text)
    created_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
