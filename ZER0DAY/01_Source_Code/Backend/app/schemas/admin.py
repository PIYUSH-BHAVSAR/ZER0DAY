from typing import Literal

from pydantic import Field, NonNegativeInt, PositiveInt

from .common import Command, Contract, Id, Result, Score, Text, Timestamp


class PolicyUpload(Contract):
    staged_file_id: Id
    expected_version: PositiveInt


class PolicyPreview(Result):
    preview_id: Id | None
    checksum: Id
    affected_cases: NonNegativeInt
    affected_categories: list[Id]
    new_required_fields: list[Text]
    errors: list[Text]


class ApplyPolicy(Command):
    preview_id: Id
    checksum: Id


class PolicyResult(Result):
    active_version: PositiveInt
    reconciled_cases: NonNegativeInt
    applied_at: Timestamp


class ReviewItem(Contract):
    review_id: Id
    reason: Text
    version: PositiveInt
    allowed_actions: list[
        Literal["REQUEST_INFO", "APPROVE_ROUTING", "RETURN_FOR_REVIEW"]
    ]


class ReviewCommand(Command):
    action: Literal["REQUEST_INFO", "APPROVE_ROUTING", "RETURN_FOR_REVIEW"]
    reason: Text


class ReviewResult(Result):
    review_id: Id
    status: Literal["PENDING", "AWAITING_INFO", "REVIEWED"]


class Analytics(Result):
    start: Timestamp
    end: Timestamp
    grievances: NonNegativeInt
    incidents: NonNegativeInt
    overdue: NonNegativeInt
    at_risk: NonNegativeInt
    completed: NonNegativeInt
    mean_resolution_hours: float | None = Field(ge=0)


class Hotspot(Contract):
    area: Text
    category_id: Id
    distinct_incidents: PositiveInt
    historical_ids: list[Id]
    hypothesis: Text | None


class AuditEntry(Contract):
    actor: Id
    action: Id
    timestamp: Timestamp
    correlation_id: Id
    result: Id
    policy_rule: Text | None
    confidence: Score | None
    trace_id: Id | None


class TechnicalHealth(Result):
    as_of: Timestamp
    demo_mode: bool
    jobs_pending: NonNegativeInt | None
    agent_calls: NonNegativeInt | None
    tokens: NonNegativeInt | None
    estimated_cost_usd: float | None = Field(ge=0)
    delivery_mode: Literal["MOCK", "REAL", "UNAVAILABLE"]


class Advance(Contract):
    command_id: Id
    days: PositiveInt = Field(le=30)


class ClockResult(Result):
    effective_at: Timestamp
    processed: NonNegativeInt
    escalated: NonNegativeInt
