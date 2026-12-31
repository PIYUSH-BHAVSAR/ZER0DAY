"""Assign pending work to a random active, unscoped reviewer."""

from secrets import choice

from sqlalchemy import exists, select

from app.models.evidence import Evidence
from app.models.grievance import Grievance, Review
from app.models.identity import RoleGrant, User
from app.models.work_order import WorkOrder

ASSIGNED_REVIEWER = "_assigned_reviewer"


def active_reviewers(db):
    return tuple(
        db.scalars(
            select(RoleGrant.user_id)
            .join(User, User.id == RoleGrant.user_id)
            .where(
                RoleGrant.role == "reviewer",
                RoleGrant.department_id.is_(None),
                User.active.is_(True),
            )
        )
    )


def select_reviewer(pool, *, exclude=None):
    eligible = tuple(reviewer for reviewer in pool if reviewer != exclude)
    return choice(eligible) if eligible else None


def assign_human_reviews(db):
    pool = active_reviewers(db)
    if not pool:
        return
    pending = exists().where(
        Review.grievance_id == Grievance.id, Review.status == "PENDING"
    )
    assigned = exists().where(
        Review.grievance_id == Grievance.id,
        Review.status == "PENDING",
        Review.reviewer_id.in_(pool),
    )
    acknowledged = exists().where(
        Review.grievance_id == Grievance.id, Review.status == "ACKNOWLEDGED"
    )
    grievances = db.scalars(
        select(Grievance)
        .where(Grievance.status == "HUMAN_REVIEW", ~assigned, pending | ~acknowledged)
        .order_by(Grievance.due_at, Grievance.id)
        .limit(200)
        .with_for_update(skip_locked=True)
    ).all()
    for grievance in grievances:
        review = db.scalar(
            select(Review)
            .where(
                Review.grievance_id == grievance.id,
                Review.status == "PENDING",
            )
            .order_by(Review.created_at.desc(), Review.id.desc())
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        if review is None:
            # An admin could hold a pending review lock during a decision.
            if db.scalar(
                select(Review.id)
                .where(Review.grievance_id == grievance.id, Review.status == "PENDING")
                .limit(1)
            ):
                continue
            review = Review(
                grievance_id=grievance.id, reason="HUMAN_REVIEW", status="PENDING"
            )
            db.add(review)
        review.reviewer_id = select_reviewer(pool, exclude=grievance.citizen_id)
    db.flush()


def current_evidence_query():
    return (
        select(Evidence)
        .join(WorkOrder, WorkOrder.id == Evidence.task_id)
        .where(
            Evidence.stage == "AFTER",
            WorkOrder.status == "EVIDENCE_REVIEW",
            Evidence.assessment["submission_revision"].astext.cast(
                WorkOrder.revision.type
            )
            == WorkOrder.revision,
        )
    )


def assign_pending_evidence(db):
    pool = active_reviewers(db)
    if not pool:
        return
    assignee = Evidence.assessment[ASSIGNED_REVIEWER].astext
    rows = db.scalars(
        current_evidence_query()
        .where(assignee.is_(None) | ~assignee.in_([str(user_id) for user_id in pool]))
        .limit(200)
        .with_for_update(of=Evidence, skip_locked=True)
    ).all()
    for evidence in rows:
        reviewer = select_reviewer(pool, exclude=evidence.uploader_id)
        if reviewer:
            evidence.assessment = {
                **evidence.assessment,
                ASSIGNED_REVIEWER: str(reviewer),
            }
    db.flush()


def assigned_to(db, order_id, user_id):
    return db.scalar(
        current_evidence_query()
        .where(
            WorkOrder.id == order_id,
            Evidence.assessment[ASSIGNED_REVIEWER].astext == str(user_id),
        )
        .limit(1)
    )


def public_assessment(assessment):
    if not assessment:
        return assessment
    result = {
        key: value for key, value in assessment.items() if key != ASSIGNED_REVIEWER
    }
    if isinstance(result.get("review"), dict):
        result["review"] = {
            key: value
            for key, value in result["review"].items()
            if key != "reviewer_id"
        }
    return result
