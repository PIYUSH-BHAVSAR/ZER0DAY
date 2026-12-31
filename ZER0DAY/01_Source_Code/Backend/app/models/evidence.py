import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class Evidence(Base):
    __tablename__ = "evidence"
    __table_args__ = (
        sa.CheckConstraint("grievance_id IS NOT NULL OR session_id IS NOT NULL"),
        sa.UniqueConstraint("object_key"),
    )
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    grievance_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.grievances.id"))
    session_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.conversation_sessions.id")
    )
    task_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.work_orders.id"))
    uploader_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.users.id"), nullable=False
    )
    stage = sa.Column(sa.Text, nullable=False)
    object_key = sa.Column(sa.Text, nullable=False)
    sha256 = sa.Column(sa.Text, nullable=False)
    perceptual_hash = sa.Column(sa.Text)
    captured_at = sa.Column(sa.DateTime(timezone=True))
    received_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
    gps = sa.Column(JSONB)
    assessment = sa.Column(JSONB)
