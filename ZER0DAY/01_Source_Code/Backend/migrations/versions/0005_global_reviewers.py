"""Allow a shared reviewer role without a department."""

from alembic import op

revision = "0005_global_reviewers"
down_revision = "0004_case_whatsapp"

SCOPED_ROLES = (
    "(role IN ('officer','supervisor','senior_officer') AND department_id IS NOT NULL)"
)
ADMIN_ROLES = "(role IN ('admin','super_admin') AND department_id IS NULL)"


def set_scope(reviewer_rule):
    op.drop_constraint(
        "valid_grant_scope", "role_grants", schema="hackfusion", type_="check"
    )
    op.create_check_constraint(
        "valid_grant_scope",
        "role_grants",
        f"{SCOPED_ROLES} OR {reviewer_rule} OR {ADMIN_ROLES}",
        schema="hackfusion",
    )


def upgrade():
    set_scope("(role = 'reviewer')")


def downgrade():
    set_scope("(role = 'reviewer' AND department_id IS NOT NULL)")
