"""Provision two demo reviewer logins and retire the former department fixtures."""

import csv
import re
from pathlib import Path
from secrets import token_urlsafe
from uuid import UUID

import httpx
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.auth import Identity
from app.core.config import settings
from app.core.database import make_engine
from app.models.identity import RoleGrant, User
from app.services.identity import principal
from scripts.staff import change_grant

MARKER = "hackfusion-reviewer-pool-v1"
LEGACY_MARKER = "hackfusion-department-reviewer-v1"
CREDENTIALS = Path(__file__).resolve().parents[2] / ".env.reviewer-pool.csv"
EMAILS = ("reviewer.1@example.com", "reviewer.2@example.com")


def provision():
    url = settings.supabase_url.rstrip("/")
    key = settings.supabase_secret_key.get_secret_value()
    if settings.app_env != "development" or not settings.demo_mode:
        raise SystemExit("Development and demo mode are required.")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", url) or not key:
        raise SystemExit("Supabase Auth administration is not configured.")
    project = url.split("//", 1)[1].split(".", 1)[0]
    engine = make_engine()
    if project not in (
        engine.url.username.split(".")[-1],
        engine.url.host.split(".")[1],
    ):
        raise SystemExit("Auth and database must use the same development project.")
    with Session(engine) as db:
        existing = {
            item.email: item
            for item in db.execute(
                text("""
                SELECT id, lower(email) AS email, raw_app_meta_data->>'demo_fixture' AS marker
                FROM auth.users WHERE lower(email) IN (:first, :second) AND deleted_at IS NULL
            """),
                {"first": EMAILS[0], "second": EMAILS[1]},
            )
        }
    if any(item.marker != MARKER for item in existing.values()):
        raise SystemExit("A requested address is already owned by another account.")
    if CREDENTIALS.exists():
        with CREDENTIALS.open(newline="", encoding="utf-8") as file:
            rows = list(csv.DictReader(file))
        if tuple(row["email"] for row in rows) != EMAILS:
            raise SystemExit("The reviewer credential file does not match the pool.")
    else:
        if existing:
            raise SystemExit(
                "Existing reviewers require their original credential file."
            )
        rows = [{"email": email, "password": token_urlsafe(18)} for email in EMAILS]
        with CREDENTIALS.open("x", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=["email", "password"])
            writer.writeheader()
            writer.writerows(rows)

    with httpx.Client(
        base_url=url,
        headers={"apikey": key, "Authorization": "Bearer " + key},
        timeout=12,
    ) as client:
        identifiers = {}
        for row in rows:
            email = row["email"]
            if email in existing:
                identifiers[email] = existing[email].id
                continue
            response = client.post(
                "/auth/v1/admin/users",
                json={
                    **row,
                    "email_confirm": True,
                    "app_metadata": {"demo_fixture": MARKER},
                },
            )
            if response.is_error:
                raise SystemExit(
                    f"Supabase rejected a pool account ({response.status_code})."
                )
            identifiers[email] = UUID(response.json()["id"])

    with Session(engine) as db, db.begin():
        legacy = db.scalars(
            text("""
            SELECT id FROM auth.users WHERE raw_app_meta_data->>'demo_fixture'=:marker
            AND lower(email) LIKE 'reviewer.d%@example.com' AND deleted_at IS NULL
        """),
            {"marker": LEGACY_MARKER},
        ).all()
        for uid in legacy:
            user = db.scalar(select(User).where(User.subject == f"supabase:{uid}"))
            if not user:
                continue
            grants = list(
                db.scalars(select(RoleGrant).where(RoleGrant.user_id == user.id))
            )
            if any(
                grant.role != "reviewer" or grant.department_id is None
                for grant in grants
            ):
                raise SystemExit("A department fixture has unrelated role grants.")
            for grant in grants:
                change_grant(db, uid, "reviewer", grant.department_id, revoke=True)
            user.active = False
        for email, uid in identifiers.items():
            valid = db.scalar(
                text("""
                SELECT EXISTS (SELECT 1 FROM auth.users WHERE id=:uid AND lower(email)=:email
                    AND raw_app_meta_data->>'demo_fixture'=:marker AND email_confirmed_at IS NOT NULL
                    AND NOT is_anonymous AND deleted_at IS NULL)
            """),
                {"uid": uid, "email": email, "marker": MARKER},
            )
            if not valid:
                raise SystemExit(
                    "A reviewer identity did not pass provisioning verification."
                )
            actor = principal(db, Identity(f"supabase:{uid}", False, email=email))
            if any(
                grant.role != "reviewer" or grant.department_id is not None
                for grant in actor.grants
            ):
                raise SystemExit("A pool account has unrelated role grants.")
            change_grant(db, uid, "reviewer", None, revoke=False)
        count = len(
            list(
                db.scalars(
                    select(RoleGrant)
                    .join(User, User.id == RoleGrant.user_id)
                    .where(
                        RoleGrant.role == "reviewer",
                        User.active.is_(True),
                    )
                )
            )
        )
        if count != 2:
            raise SystemExit(
                "Existing non-fixture reviewer grants prevent an exactly two-account pool."
            )
    print(
        f"Verified two shared reviewer accounts and retired {len(legacy)} former department fixtures."
    )


if __name__ == "__main__":
    provision()
