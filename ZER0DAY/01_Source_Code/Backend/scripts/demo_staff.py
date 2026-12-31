"""Provision the Water demo officer on the configured development Supabase project."""

import os
import re
from getpass import getpass
from uuid import UUID

import httpx
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.auth import Identity
from app.core.config import settings
from app.core.database import make_engine
from app.models.policy import Department
from app.services.identity import principal
from scripts.staff import change_grant

EMAIL = "deptwater@example.com"
DEPARTMENT = "D002"
MARKER = "hackfusion-water-demo"


def provision(password: str):
    url = settings.supabase_url.rstrip("/")
    key = settings.supabase_secret_key.get_secret_value()
    if settings.app_env != "development" or not settings.demo_mode:
        raise SystemExit("Requires APP_ENV=development and DEMO_MODE=true.")
    if (
        not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", url)
        or not key
        or not password
    ):
        raise SystemExit("Configure Supabase and supply the demo password.")
    project = url.split("//")[1].split(".")[0]
    engine = make_engine()
    if project not in (
        engine.url.username.split(".")[-1],
        engine.url.host.split(".")[1],
    ):
        raise SystemExit("Auth and database must use the same Supabase project.")
    with Session(engine) as db, db.begin():
        if (
            db.scalar(
                select(Department.department_name).where(
                    Department.department_id == DEPARTMENT
                )
            )
            != "Water Supply Department"
        ):
            raise SystemExit("Check the Water department seed.")
        existing = db.execute(
            text("""
            SELECT id, raw_app_meta_data ->> 'demo_fixture' AS marker
            FROM auth.users WHERE lower(email)=:email AND deleted_at IS NULL
        """),
            {"email": EMAIL},
        ).one_or_none()
        if existing:
            if existing.marker != MARKER:
                raise SystemExit("This address belongs to another account.")
            uid = existing.id
        else:
            response = httpx.post(
                url + "/auth/v1/admin/users",
                headers={"apikey": key, "Authorization": "Bearer " + key},
                json={
                    "email": EMAIL,
                    "password": password,
                    "email_confirm": True,
                    "app_metadata": {"demo_fixture": MARKER},
                },
                timeout=12,
            )
            if response.is_error:
                raise SystemExit(
                    f"Supabase rejected demo creation ({response.status_code})."
                )
            uid = UUID(response.json()["id"])
        if not db.scalar(
            text("""
            SELECT EXISTS (SELECT 1 FROM auth.users WHERE id=:uid AND email=:email
                AND raw_app_meta_data ->> 'demo_fixture'=:marker
                AND email_confirmed_at IS NOT NULL AND NOT is_anonymous AND deleted_at IS NULL)
        """),
            {"uid": uid, "email": EMAIL, "marker": MARKER},
        ):
            raise SystemExit("Demo identity could not be verified.")
        actor = principal(db, Identity(f"supabase:{uid}", False, email=EMAIL))
        if any(
            g.role != "officer" or g.department_id != DEPARTMENT for g in actor.grants
        ):
            raise SystemExit("Unexpected roles. Review this demo account.")
        change_grant(db, uid, "officer", DEPARTMENT, revoke=False)
        print(f"Water officer {EMAIL} ({DEPARTMENT})")


if __name__ == "__main__":
    provision(os.getenv("DEMO_STAFF_PASSWORD") or getpass("Demo password: "))
