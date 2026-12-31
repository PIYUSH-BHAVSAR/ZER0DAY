from typing import Literal

from .auth import Channel
from .common import Contract, Id, Language, Result, Timestamp


class DeliveryEvent(Contract):
    event_id: Id
    type: Literal[
        "REGISTERED",
        "HUMAN_REVIEW",
        "ASSIGNED",
        "PROGRESS",
        "DELAY",
        "RESOLUTION_REPORTED",
        "REOPENED",
        "ESCALATED",
        "CLOSED",
        "REMINDER",
    ]
    grievance_id: Id
    recipient_ref: Id
    channel: Channel
    language: Language
    template: Id
    idempotency_key: Id
    due_at: Timestamp


class DeliveryOutcome(Contract):
    event_id: Id
    status: Literal["ACCEPTED", "DELIVERED", "FAILED", "UNKNOWN"]
    mode: Literal["SIMULATED", "ACTUAL"]
    provider_ref: Id | None
    retryable: bool
    error_code: Id | None


class MockAction(Contract):
    request_id: Id
    grievance_id: Id
    action: Literal["ASSIGN", "ESCALATE", "RESOLVE"]
    department_id: Id


class MockResult(Result):
    request_id: Id
    status: Literal["SIMULATED", "FAILED"]
