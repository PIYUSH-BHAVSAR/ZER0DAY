from typing import Literal

from pydantic import PositiveInt, model_validator

from .common import Command, Contract, Id, Priority, Result, Text, Timestamp

TaskStatus = Literal["BLOCKED", "READY", "IN_PROGRESS", "EVIDENCE_REVIEW", "COMPLETED"]
Action = Literal["START", "UPDATE_PROGRESS", "SUBMIT_EVIDENCE", "TRANSFER", "REVIEW"]


class Dependency(Contract):
    task_id: Id
    status: TaskStatus


class WorkOrder(Contract):
    task_id: Id
    incident_id: Id
    department_id: Id
    owner_id: Id | None
    action: Text
    status: TaskStatus
    priority: Priority
    due_at: Timestamp
    dependencies: list[Dependency]
    allowed_actions: list[Action]
    version: PositiveInt

    @model_validator(mode="after")
    def startable(self):
        if "START" in self.allowed_actions and (
            self.status != "READY"
            or any(d.status != "COMPLETED" for d in self.dependencies)
        ):
            raise ValueError("Cannot start unavailable task")
        return self


class Progress(Command):
    action: Literal["START", "UPDATE_PROGRESS", "SUBMIT_EVIDENCE"]
    note: Text | None = None
    evidence_ids: list[Id] = []

    @model_validator(mode="after")
    def requires_evidence(self):
        if self.action == "SUBMIT_EVIDENCE" and not self.evidence_ids:
            raise ValueError("Missing evidence")
        return self


class Transfer(Command):
    target_department_id: Id
    reason: Text


class WorkResult(Result):
    task: WorkOrder
    dispatch: Literal["NOT_REQUIRED", "QUEUED", "SIMULATED", "FAILED", "ACCEPTED"]
