"""Public aggregates with broad allowlisted areas and small-group suppression."""

from collections import defaultdict

from sqlalchemy import select

from app.core.config import settings
from app.models.grievance import Grievance
from app.models.policy import CategoryPolicy, Department, PolicyVersion
from app.schemas.public import PublicIssue, PublicStats

MIN_GROUP = 3


def display_area(grievance, policy, departments):
    department = departments.get(policy.responsible_department_id)
    if not department:
        return None, None
    allowed = [
        part.strip()
        for part in department.jurisdiction_mapping.partition(":")[-1].split(";")
    ]
    supplied = (grievance.facts.get("taluka") or "").strip().casefold()
    return next(
        (label for label in allowed if label.casefold() == supplied), None
    ), department


def public_context(db):
    active = db.scalar(select(PolicyVersion.id).where(PolicyVersion.active.is_(True)))
    policies = (
        {
            p.category_id: p
            for p in db.scalars(
                select(CategoryPolicy).where(CategoryPolicy.version_id == active)
            )
            if not p.sensitive and not p.identity_hiding
        }
        if active
        else {}
    )
    departments = {d.department_id: d for d in db.scalars(select(Department))}
    return policies, departments


def eligible(db, grievance, policies, departments):
    policy = policies.get(grievance.category_id)
    original = db.get(
        CategoryPolicy, (grievance.original_version_id, grievance.original_category_id)
    )
    if not policy or not original or original.sensitive or original.identity_hiding:
        return None
    area, department = display_area(grievance, policy, departments)
    return (area, policy, department) if area else None


def project(db, now, correlation):
    policies, departments = public_context(db)
    groups = defaultdict(list)
    for grievance in db.scalars(select(Grievance)):
        context = eligible(db, grievance, policies, departments)
        if not context:
            continue
        area, policy, department = context
        status = (
            "RESOLVED"
            if grievance.status == "CLOSED"
            else "IN_PROGRESS"
            if grievance.status in {"ASSIGNED", "IN_PROGRESS", "AWAITING_CONFIRMATION"}
            else "OPEN"
        )
        groups[(area, policy.category, department.department_name, status)].append(
            grievance
        )
    items, total, resolved = [], 0, 0
    for (area, category, department, status), cases in sorted(groups.items()):
        if len(cases) < MIN_GROUP:
            continue
        total += len(cases)
        resolved += len(cases) if status == "RESOLVED" else 0
        elapsed = sorted(max(0, (now - g.submitted_at).days) for g in cases)
        items.append(
            PublicIssue(
                area=area,
                category=category,
                department=department,
                status=status,
                elapsed_days=elapsed[len(elapsed) // 2],
            )
        )
    return items, PublicStats(
        correlation_id=correlation,
        as_of=now,
        visible_issues=total,
        resolved_issues=resolved,
        synthetic=settings.demo_mode,
    )
