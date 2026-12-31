import sqlalchemy as sa

from app.core.database import Base


class Escalation(Base):
    __tablename__ = "escalation_history"
    __table_args__ = (sa.UniqueConstraint("grievance_id", "trigger_key"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    grievance_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.grievances.id"), nullable=False
    )
    trigger_key = sa.Column(sa.Text, nullable=False)
    created_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
    old_owner = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"))
    new_owner = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"))
    old_due_at = sa.Column(sa.DateTime(timezone=True), nullable=False)
    new_due_at = sa.Column(sa.DateTime(timezone=True), nullable=False)
    level = sa.Column(sa.Integer, nullable=False)
    reason = sa.Column(sa.Text, nullable=False)


class SlaAlert(Base):
    __tablename__ = "sla_alerts"
    __table_args__ = (sa.UniqueConstraint("grievance_id", "trigger_key"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    grievance_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.grievances.id"), nullable=False
    )
    trigger_key = sa.Column(sa.Text, nullable=False)
    created_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
    reason = sa.Column(sa.Text, nullable=False)
    risk = sa.Column(sa.Float)
