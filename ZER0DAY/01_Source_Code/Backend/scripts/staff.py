"""Database-operator command. Use only for authorized, invited Supabase staff."""

import argparse
from typing import get_args
from uuid import UUID, uuid4

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.core.database import make_engine
from app.models.audit_outbox import AuditLog
from app.models.identity import RoleGrant, User
from app.schemas.auth import Role


def change_grant(
    db: Session, subject: UUID, role: Role, department: str | None, *, revoke: bool
) -> bool:
    if role not in get_args(Role) or (
        role != "reviewer"
        and (role in ("admin", "super_admin")) != (department is None)
    ):
        raise ValueError("Department scope does not match role")
    user = db.scalar(
        select(User).where(User.subject == "supabase:" + str(subject)).with_for_update()
    )
    if not user or (not revoke and not user.active):
        raise ValueError(
            "Active local account required. Have the invitee access /api/auth/me first."
        )
    grant = db.scalar(
        select(RoleGrant).where(
            RoleGrant.user_id == user.id,
            RoleGrant.role == role,
            RoleGrant.department_id == department,
        )
    )
    if revoke:
        if not grant:
            return False
        db.delete(grant)
    else:
        if grant:
            return False
        db.add(RoleGrant(user_id=user.id, role=role, department_id=department))
    db.add(
        AuditLog(
            actor="DB_OPERATOR:" + db.scalar(select(func.current_user())),
            correlation_id=str(uuid4()),
            action="revoke_role" if revoke else "grant_role",
            rule="operator_provisioning",
            retrieved_ids=[],
            summary=f"user={user.id} role={role} department={department}",
            result="success",
        )
    )
    db.flush()
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation", choices=["grant", "revoke"])
    parser.add_argument("supabase_user_id", type=UUID)
    parser.add_argument("role", choices=get_args(Role))
    parser.add_argument("--department")
    args = parser.parse_args()
    with Session(make_engine()) as db, db.begin():
        if args.operation == "grant" and not db.scalar(
            text("""SELECT EXISTS (
            SELECT 1 FROM auth.users WHERE id=:uid AND is_anonymous=false
            AND email_confirmed_at IS NOT NULL AND invited_at IS NOT NULL
            AND deleted_at IS NULL)"""),
            {"uid": args.supabase_user_id},
        ):
            parser.error("An invited, confirmed Supabase staff account is required")
        changed = change_grant(
            db,
            args.supabase_user_id,
            args.role,
            args.department,
            revoke=args.operation == "revoke",
        )
    print("Role updated" if changed else "No change")


if __name__ == "__main__":
    main()
