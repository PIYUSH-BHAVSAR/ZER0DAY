import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class Event(Base):
    __tablename__ = "grievance_events"
    __table_args__ = (sa.Index("event_timeline", "grievance_id", "created_at"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    grievance_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.grievances.id"), nullable=False
    )
    event_type = sa.Column(sa.Text, nullable=False)
    payload = sa.Column(JSONB, nullable=False)
    created_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (
        sa.CheckConstraint("confidence BETWEEN 0 AND 1"),
        sa.Index("audit_correlation", "correlation_id"),
    )
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    grievance_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.grievances.id"))
    actor = sa.Column(sa.Text, nullable=False)
    correlation_id = sa.Column(sa.Text, nullable=False)
    trace_id = sa.Column(sa.Text)
    model = sa.Column(sa.Text)
    confidence = sa.Column(sa.Float)
    action = sa.Column(sa.Text, nullable=False)
    rule = sa.Column(sa.Text)
    retrieved_ids = sa.Column(JSONB, nullable=False)
    summary = sa.Column(sa.Text, nullable=False)
    result = sa.Column(sa.Text, nullable=False)
    created_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )


class Notification(Base):
    __tablename__ = "notification_outbox"
    __table_args__ = (
        sa.UniqueConstraint("event_id", "recipient_ref", "channel"),
        sa.Index(
            "outbox_due",
            "next_attempt_at",
            postgresql_where=sa.text("next_attempt_at IS NOT NULL"),
        ),
    )
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    event_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.grievance_events.id"), nullable=False
    )
    recipient_ref = sa.Column(sa.Text, nullable=False)
    channel = sa.Column(sa.Text, nullable=False)
    language = sa.Column(sa.Text, nullable=False)
    payload = sa.Column(JSONB, nullable=False)
    status = sa.Column(sa.Text, nullable=False)
    next_attempt_at = sa.Column(sa.DateTime(timezone=True))


class DeliveryAttempt(Base):
    __tablename__ = "delivery_attempts"
    __table_args__ = (sa.UniqueConstraint("notification_id", "attempt"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    notification_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.notification_outbox.id"), nullable=False
    )
    attempt = sa.Column(sa.Integer, nullable=False)
    simulated = sa.Column(sa.Boolean, nullable=False)
    outcome = sa.Column(sa.Text, nullable=False)
    provider_ref = sa.Column(sa.Text)
    created_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )


class Job(Base):
    __tablename__ = "jobs"
    __table_args__ = (sa.UniqueConstraint("job_key"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    job_key = sa.Column(sa.Text, nullable=False)
    kind = sa.Column(sa.Text, nullable=False)
    due_at = sa.Column(sa.DateTime(timezone=True), nullable=False)
    lease_until = sa.Column(sa.DateTime(timezone=True))
    worker = sa.Column(sa.Text)
    payload = sa.Column(JSONB, nullable=False)
    status = sa.Column(sa.Text, nullable=False)
