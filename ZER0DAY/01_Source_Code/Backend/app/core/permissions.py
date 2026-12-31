"""Resource owners and department scopes always come from loaded database rows."""

from uuid import UUID

from app.schemas.auth import Principal, Role


def owns(actor: Principal, citizen_id: UUID) -> bool:
    return actor.user_id == citizen_id


def has_role(actor: Principal, role: Role, department_id: str | None = None) -> bool:
    return not actor.guest and any(
        g.role == role and g.department_id == department_id for g in actor.grants
    )


def can_view_department(
    actor: Principal, department_id: str, *, restricted: bool
) -> bool:
    if not department_id:
        return False
    if restricted:
        return has_role(actor, "reviewer", department_id)
    return any(
        has_role(actor, r, department_id)
        for r in ("officer", "supervisor", "senior_officer")
    )
