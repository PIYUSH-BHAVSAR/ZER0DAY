import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class SeedBatch(Base):
    __tablename__ = "seed_batches"
    __table_args__ = (sa.UniqueConstraint("checksum"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    checksum = sa.Column(sa.Text, nullable=False)
    source = sa.Column(sa.Text, nullable=False)
    counts = sa.Column(JSONB, nullable=False)
    imported_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )


class Department(Base):
    __tablename__ = "departments"
    department_id = sa.Column(sa.Text, primary_key=True)
    department_name = sa.Column(sa.Text, nullable=False)
    service_scope = sa.Column(sa.Text, nullable=False)
    jurisdiction_type = sa.Column(sa.Text, nullable=False)
    jurisdiction_mapping = sa.Column(sa.Text, nullable=False)
    contact_email_demo = sa.Column(sa.Text, nullable=False)
    contact_channel = sa.Column(sa.Text, nullable=False)
    mock_webhook_id = sa.Column(sa.Text, nullable=False)
    is_real_contact = sa.Column(sa.Boolean, nullable=False)
    notes = sa.Column(sa.Text, nullable=False)


class PolicyVersion(Base):
    __tablename__ = "policy_versions"
    __table_args__ = (
        sa.UniqueConstraint("sequence"),
        sa.UniqueConstraint("checksum"),
        sa.Index(
            "one_active_policy",
            "active",
            unique=True,
            postgresql_where=sa.text("active"),
        ),
    )
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    sequence = sa.Column(sa.Integer, nullable=False)
    checksum = sa.Column(sa.Text, nullable=False)
    active = sa.Column(sa.Boolean, nullable=False)
    applied_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
    configuration = sa.Column(JSONB, nullable=False)


class CategoryPolicy(Base):
    __tablename__ = "category_policies"
    __table_args__ = (
        sa.CheckConstraint("sla_days > 0"),
        sa.CheckConstraint(
            "NOT (auto_resolution_allowed AND (sensitive OR identity_hiding))"
        ),
        sa.Index("policy_department", "responsible_department_id"),
    )
    version_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.policy_versions.id"), primary_key=True
    )
    required_fields = sa.Column(JSONB, nullable=False)
    category_id = sa.Column(sa.Text, primary_key=True)
    category = sa.Column(sa.Text, nullable=False)
    subcategory = sa.Column(sa.Text, nullable=False)
    responsible_department_id = sa.Column(
        sa.Text, sa.ForeignKey("hackfusion.departments.department_id"), nullable=False
    )
    responsible_department = sa.Column(sa.Text, nullable=False)
    default_assignee = sa.Column(sa.Text, nullable=False)
    sla_days = sa.Column(sa.Integer, nullable=False)
    sensitive = sa.Column(sa.Boolean, nullable=False)
    identity_hiding = sa.Column(sa.Boolean, nullable=False)
    default_priority = sa.Column(sa.Text, nullable=False)
    auto_resolution_allowed = sa.Column(sa.Boolean, nullable=False)
    policy_note = sa.Column(sa.Text, nullable=False)
