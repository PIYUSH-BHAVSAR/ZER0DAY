"""Private evidence submission and explicit supervisor verification."""

from datetime import datetime, timezone
from hashlib import sha256
from uuid import UUID, uuid4

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.agents.verification.assessment import assess, compare_visual, image_hash
from app.core.config import settings
from app.core.permissions import has_role
from app.integrations.observability.tracing import traced_step
from app.models.evidence import Evidence
from app.models.grievance import Grievance
from app.models.policy import CategoryPolicy, PolicyVersion
from app.models.work_order import WorkOrder
from app.schemas.auth import Principal
from app.services.identity import AccessDenied
from app.services.notifications.outbox import publish
from app.services.reviewer_pool import (
    ASSIGNED_REVIEWER,
    active_reviewers,
    select_reviewer,
)
from app.services.work_orders import coordination


def object_path(key: str):
    # Only generated UUID keys may be resolved in private storage.
    if len(key) != 32 or any(c not in "0123456789abcdef" for c in key):
        raise ValueError("Invalid storage key")
    return settings.intake_upload_dir / key


def authorize_incident(db: Session, incident_id):
    grievances = list(
        db.scalars(select(Grievance).where(Grievance.incident_id == incident_id))
    )
    if not grievances:
        raise AccessDenied
    active = db.scalar(select(PolicyVersion.id).where(PolicyVersion.active.is_(True)))
    for grievance in grievances:
        for version in {grievance.version_id, active}:
            category = (
                db.get(CategoryPolicy, (version, grievance.category_id))
                if version
                else None
            )
            if not category or category.sensitive or category.identity_hiding:
                raise AccessDenied
    return grievances


@traced_step("evidence-submit", "tool")
def submit(
    db: Session,
    actor: Principal,
    order_id: UUID,
    revision: int,
    content: bytes,
    content_type: str,
    gps: dict | None,
    captured_at: datetime | None,
    visual_consent: bool,
    correlation_id: str,
):
    order = coordination._locked(db, order_id)
    coordination._authorize(actor, order)
    digest = sha256(content).hexdigest()
    existing = db.scalar(
        select(Evidence).where(
            Evidence.task_id == order.id,
            Evidence.stage == "AFTER",
            Evidence.sha256 == digest,
        )
    )
    if existing:
        return existing
    if order.revision != revision or order.status != "IN_PROGRESS":
        raise coordination.WorkConflict(
            "Work must be in progress at the current revision"
        )
    if captured_at and captured_at.tzinfo is None:
        raise ValueError("Capture time must include a timezone")
    perceptual = image_hash(content, content_type)
    grievances = authorize_incident(db, order.incident_id)
    ids = [g.id for g in grievances]
    # Compare exact hashes globally and nearby incident images for visual reuse.
    comparisons = list(
        db.scalars(
            select(Evidence).where(
                or_(Evidence.sha256 == digest, Evidence.grievance_id.in_(ids))
            )
        )
    )
    result = assess(content, perceptual, comparisons, gps, captured_at)
    for item in comparisons:
        if item.stage == "INTAKE" and item.grievance_id in ids:
            if item.sha256 == digest:
                result["flags"] = sorted(set(result["flags"] + ["EXACT_REUSE"]))
            elif not item.perceptual_hash:
                try:
                    before = object_path(item.object_key).read_bytes()
                    mime = (item.assessment or {}).get("content_type", "")
                    old_hash = image_hash(before, mime)
                    hashes = [old_hash] + [
                        image_hash(before, mime, crop) for crop in (0.1, 0.2, 0.3)
                    ]
                    if any(
                        (int(h, 16) ^ int(perceptual, 16)).bit_count() <= 5
                        for h in hashes
                    ):
                        result["flags"] = sorted(
                            set(result["flags"] + ["POSSIBLE_VISUAL_REUSE"])
                        )
                except (ValueError, OSError):
                    pass
    if visual_consent:
        before = next(
            (
                item
                for item in comparisons
                if item.stage == "INTAKE"
                and item.grievance_id in ids
                and (item.assessment or {}).get("content_type")
                in {"image/jpeg", "image/png"}
            ),
            None,
        )
        if before:
            try:
                result["visual"] = compare_visual(
                    object_path(before.object_key).read_bytes(),
                    content,
                    before.assessment["content_type"],
                    content_type,
                    "Municipal field repair",
                    correlation_id,
                )
            except (OSError, RuntimeError, ValueError):
                result["flags"].append("VISUAL_ASSESSMENT_UNAVAILABLE")
        else:
            result["flags"].append("NO_BEFORE_IMAGE")
    key = uuid4().hex
    path = object_path(key)
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with path.open("xb") as handle:
        handle.write(content)
    evidence = Evidence(
        id=uuid4(),
        grievance_id=grievances[0].id,
        task_id=order.id,
        uploader_id=actor.user_id,
        stage="AFTER",
        object_key=key,
        sha256=digest,
        perceptual_hash=perceptual,
        gps=gps,
        captured_at=captured_at,
        assessment={
            **result,
            "content_type": content_type,
            "submission_revision": order.revision + 1,
        },
    )
    reviewer = select_reviewer(active_reviewers(db), exclude=actor.user_id)
    if reviewer:
        evidence.assessment = {**evidence.assessment, ASSIGNED_REVIEWER: str(reviewer)}
    db.add(evidence)
    order.status = "EVIDENCE_REVIEW"
    order.revision += 1
    coordination._events(
        db,
        order.incident_id,
        "EVIDENCE_SUBMITTED",
        {"work_order_id": str(order.id), "evidence_id": str(evidence.id)},
    )
    coordination._audit(
        db,
        grievances[0].id,
        str(actor.user_id),
        correlation_id,
        "EVIDENCE_SUBMITTED",
        "HUMAN_REVIEW",
        f"Evidence {evidence.id}",
    )
    return evidence


def approval_block(assessment):
    data = assessment or {}
    flags = set(data.get("flags", []))
    if "EXACT_REUSE" in flags:
        return "Reused image requires new evidence"
    if flags & {
        "LOCATION_MISMATCH",
        "FUTURE_CAPTURE_TIME",
        "POSSIBLE_VISUAL_REUSE",
        "VISUAL_ASSESSMENT_UNAVAILABLE",
    }:
        return "Suspicious or failed verification. Request fresh evidence."
    visual = data.get("visual")
    if visual is not None and (
        visual.get("concerns")
        or not visual.get("repair_demonstrated")
        or not visual.get("observations")
    ):
        return "Visual comparison did not confirm repair without concerns. Request fresh evidence."
    return None


@traced_step("evidence-review", "tool")
def review(
    db: Session,
    actor: Principal,
    order_id: UUID,
    evidence_id: UUID,
    revision: int,
    approve: bool,
    reason: str,
    correlation_id: str,
):
    order = coordination._locked(db, order_id)
    pool = active_reviewers(db)
    if pool:
        if not has_role(actor, "reviewer"):
            raise AccessDenied
    elif not (
        has_role(actor, "supervisor", order.department_id)
        or has_role(actor, "senior_officer", order.department_id)
    ):
        raise AccessDenied
    authorize_incident(db, order.incident_id)
    evidence = db.get(Evidence, evidence_id)
    if not evidence or evidence.task_id != order.id or evidence.stage != "AFTER":
        raise coordination.WorkConflict("Evidence unavailable")
    if pool and (evidence.assessment or {}).get(ASSIGNED_REVIEWER) != str(
        actor.user_id
    ):
        raise AccessDenied
    if evidence.uploader_id == actor.user_id:
        raise AccessDenied
    if (
        order.revision != revision
        or order.status != "EVIDENCE_REVIEW"
        or not reason.strip()
    ):
        raise coordination.WorkConflict("Current evidence review and reason required")
    if (evidence.assessment or {}).get("submission_revision") != revision:
        raise coordination.WorkConflict("Evidence belongs to an earlier revision")
    if approve and (reason_blocked := approval_block(evidence.assessment)):
        raise coordination.WorkConflict(reason_blocked)
    evidence.assessment = {
        **(evidence.assessment or {}),
        "review": {
            "approved": approve,
            "reason": reason.strip(),
            "reviewer_id": str(actor.user_id),
            "reviewed_at": datetime.now(timezone.utc).isoformat(),
        },
    }
    order.status = "COMPLETED" if approve else "IN_PROGRESS"
    order.revision += 1
    if approve:
        coordination.release_dependents(db, order)
        remaining = db.scalar(
            select(WorkOrder.id)
            .where(
                WorkOrder.incident_id == order.incident_id,
                WorkOrder.status != "COMPLETED",
            )
            .limit(1)
        )
        if not remaining:
            for grievance in authorize_incident(db, order.incident_id):
                if grievance.status in {"REGISTERED", "ASSIGNED", "IN_PROGRESS"}:
                    grievance.status = "AWAITING_CONFIRMATION"
                    grievance.revision += 1
                    publish(
                        db,
                        grievance,
                        "RESOLUTION_REPORTED",
                        {"work_order_id": str(order.id)},
                    )
    coordination._events(
        db,
        order.incident_id,
        "EVIDENCE_REVIEWED",
        {"work_order_id": str(order.id), "approved": approve},
    )
    coordination._audit(
        db,
        evidence.grievance_id,
        str(actor.user_id),
        correlation_id,
        "EVIDENCE_REVIEWED",
        order.status,
        f"Evidence {evidence.id}",
    )
    return order
