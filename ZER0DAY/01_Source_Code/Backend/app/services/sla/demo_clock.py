"""Persistent, cohort-scoped demo time. Never changes system time."""

from datetime import timedelta
from hashlib import sha256
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.audit_outbox import Job
from app.models.grievance import Grievance
from app.services.escalation.service import scan, utc_now


def advance(db: Session, ids: list[UUID], hours: int, correlation: str):
    if settings.app_env != "development" or not settings.demo_mode:
        raise PermissionError("Demo clock disabled")
    if not ids or not 1 <= hours <= 720:
        raise ValueError("Provide a cohort and 1 to 720 hours")
    ids = sorted(set(ids), key=str)
    key = "demo-sla:" + sha256(",".join(map(str, ids)).encode()).hexdigest()
    db.execute(select(func.pg_advisory_xact_lock(func.hashtextextended(key, 0))))
    cases = db.scalars(select(Grievance).where(Grievance.id.in_(ids))).all()
    if len(cases) != len(ids) or any(
        (g.facts.get("custom_fields") or {}).get("sla_demo_fixture") != "synthetic"
        for g in cases
    ):
        raise ValueError("Only explicitly marked synthetic SLA demo cases are allowed")
    clock = db.scalar(select(Job).where(Job.job_key == key).with_for_update())
    offset = (clock.payload["offset_hours"] if clock else 0) + hours
    if offset > 8760:
        raise ValueError("Demo clock offset exceeds one year")
    now = utc_now() + timedelta(hours=offset)
    if clock:
        clock.payload = {"offset_hours": offset, "grievance_ids": list(map(str, ids))}
    else:
        db.add(
            Job(
                job_key=key,
                kind="DEMO_SLA_CLOCK",
                due_at=now,
                payload={"offset_hours": offset, "grievance_ids": list(map(str, ids))},
                status="ACTIVE",
            )
        )
    return {
        "offset_hours": offset,
        "effective_time": now,
        "results": scan(db, now, correlation, ids, simulated=True),
    }
