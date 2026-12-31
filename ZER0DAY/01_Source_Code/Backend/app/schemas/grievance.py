from typing import Literal

from pydantic import NonNegativeInt, PositiveInt

from .common import Contract, Id, Priority, Result, Score, Text, Timestamp

Status = Literal[
    "REGISTERED",
    "ASSIGNED",
    "HUMAN_REVIEW",
    "IN_PROGRESS",
    "EVIDENCE_REVIEW",
    "AWAITING_CITIZEN_CONFIRMATION",
    "CLOSED",
    "REOPENED",
]


class Category(Contract):
    category_id: Id
    category: Text
    subcategory: Text
    schema_version: PositiveInt


class Department(Contract):
    department_id: Id
    name: Text


class TimelineEntry(Contract):
    at: Timestamp
    status: Status
    summary: Text


class Citation(Contract):
    document_id: Id
    title: Text
    page: PositiveInt
    version: Id


class CaseSummary(Contract):
    grievance_id: Id
    reference: Id
    status: Status
    submitted_at: Timestamp
    due_at: Timestamp | None
    department: Department | None


class CaseView(CaseSummary, Result):
    timeline: list[TimelineEntry]
    allowed_actions: list[Literal["ADD_EVIDENCE", "GIVE_FEEDBACK"]]
    answer: Text | None
    citations: list[Citation]


class Precedent(Contract):
    history_id: Id
    similarity: float
    resolution: Text | None
    rationale: Text


class Incident(Result):
    incident_id: Id
    category_id: Id
    report_count: PositiveInt
    priority: Priority
    task_ids: list[Id]
    confidence: Score | None
    policy_reason: Text
    recommendation: Text | None
    precedents: list[Precedent]


class Feedback(Contract):
    event_id: Id
    decision: Literal["RESOLVED", "DISPUTED", "CLARIFICATION"]
    comment: Text | None = None
    attachments: list[Id]


class FeedbackResult(Result):
    grievance_id: Id
    status: Status
    escalation_level: NonNegativeInt
    due_at: Timestamp | None


class Evidence(Contract):
    attachment_id: Id
    stage: Literal["BEFORE", "AFTER", "CITIZEN_VERIFICATION"]
    task_id: Id | None
    captured_at: Timestamp | None


class EvidenceResult(Result):
    evidence_id: Id
    received_at: Timestamp
    review_status: Literal["PENDING", "HUMAN_REVIEW"]
