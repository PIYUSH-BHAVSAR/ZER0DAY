import sqlalchemy as sa

from app.core.database import Base


class User(Base):
    __tablename__ = "users"
    __table_args__ = (sa.UniqueConstraint("subject"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    active = sa.Column(sa.Boolean, nullable=False, server_default=sa.true())
    subject = sa.Column(sa.Text, nullable=False)
    created_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )


class RoleGrant(Base):
    __tablename__ = "role_grants"
    __table_args__ = (
        sa.CheckConstraint(
            "(role IN ('officer','supervisor','senior_officer') AND department_id IS NOT NULL) OR role = 'reviewer' OR (role IN ('admin','super_admin') AND department_id IS NULL)",
            name="valid_grant_scope",
        ),
        sa.UniqueConstraint(
            "user_id", "role", "department_id", postgresql_nulls_not_distinct=True
        ),
    )
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    user_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"), nullable=False)
    role = sa.Column(sa.Text, nullable=False)
    department_id = sa.Column(
        sa.Text, sa.ForeignKey("hackfusion.departments.department_id")
    )


class ChannelLink(Base):
    __tablename__ = "channel_links"
    __table_args__ = (sa.UniqueConstraint("provider", "subject"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    user_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"), nullable=False)
    provider = sa.Column(sa.Text, nullable=False)
    subject = sa.Column(sa.Text, nullable=False)
    verified_at = sa.Column(sa.DateTime(timezone=True), nullable=False)


class ContactPreference(Base):
    __tablename__ = "contact_preferences"
    __table_args__ = (
        sa.CheckConstraint(
            "channel IN ('email','sms','whatsapp','voice')",
            name="valid_contact_channel",
        ),
    )
    user_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"), primary_key=True)
    channel = sa.Column(sa.Text, nullable=False)
    destination = sa.Column(sa.Text, nullable=False)
    consented_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
    verified_at = sa.Column(sa.DateTime(timezone=True))


class TrackingAccess(Base):
    __tablename__ = "tracking_access"
    grievance_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.grievances.id"), primary_key=True
    )
    token_digest = sa.Column(sa.LargeBinary, unique=True, nullable=False)
    expires_at = sa.Column(sa.DateTime(timezone=True), nullable=False)


class CaseWhatsApp(Base):
    """One independent opt-in per grievance. Never used to authenticate a citizen."""

    __tablename__ = "case_whatsapp"
    grievance_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.grievances.id"), primary_key=True
    )
    subscription_id = sa.Column(sa.Uuid, nullable=False, unique=True)
    challenge = sa.Column(sa.LargeBinary, unique=True)
    expires_at = sa.Column(sa.DateTime(timezone=True))
    consented_at = sa.Column(sa.DateTime(timezone=True), nullable=False)
    verified_at = sa.Column(sa.DateTime(timezone=True))
    destination = sa.Column(sa.Text)
