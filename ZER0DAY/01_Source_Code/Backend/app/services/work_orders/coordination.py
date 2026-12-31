"""Transactional execution of validated incident plans and department actions."""

from datetime import timedelta
from graphlib import TopologicalSorter
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.permissions import has_role
from app.integrations.observability.tracing import traced_step
from app.models.audit_outbox import AuditLog, Event
from app.models.grievance import Grievance
from app.models.incident import Incident
from app.models.work_order import TaskDependency, Transfer, WorkOrder
from app.schemas.auth import Principal
from app.services.identity import AccessDenied
from app.services.notifications.outbox import enqueue


class WorkConflict(ValueError):
    pass


def _audit(db, grievance_id, actor, correlation_id, action, result, summary):
    db.add(
        AuditLog(
            grievance_id=grievance_id,
            actor=actor,
            correlation_id=correlation_id,
            action=action,
            result=result,
            summary=summary,
            retrieved_ids={},
        )
    )


def _events(db, incident_id, kind, payload):
    for grievance in db.scalars(
        select(Grievance).where(Grievance.incident_id == incident_id)
    ):
        event = Event(grievance_id=grievance.id, event_type=kind, payload=payload)
        db.add(event)
        template = {
            "EVIDENCE_SUBMITTED":"PROGRESS", "EVIDENCE_REVIEWED":"PROGRESS", "TRANSFER_LOOP_STOPPED":"PROGRESS",
            "WORK_PLAN_CREATED": "ASSIGNED", "WORK_ORDER_STATUS": "PROGRESS",
            "WORK_ORDER_TRANSFERRED": "ASSIGNED", "WORK_ORDER_READY": "PROGRESS",
        }.get(kind)
        if template:
            enqueue(db, event, grievance, template)


def mock_dispatch(order: WorkOrder) -> dict:
    """Local business webhook adapter. No network calls or real dispatch."""
    return {"reference": f"mock:{order.id}", "outcome": "SIMULATED"}


@traced_step("create-work-plan", "tool")
def create_plan(
    db: Session, grievance: Grievance, tasks: list[dict], correlation_id: str
):
    """Called inside registration after policy validation and incident grouping."""
    if not grievance.incident_id:
        raise WorkConflict("Incident required")
    db.execute(
        select(Incident.id)
        .where(Incident.id == grievance.incident_id)
        .with_for_update()
    )
    existing = list(
        db.scalars(
            select(WorkOrder).where(WorkOrder.incident_id == grievance.incident_id)
        )
    )
    if existing:
        return existing
    keys = {task["key"] for task in tasks}
    graph = TopologicalSorter()
    if len(keys) != len(tasks):
        raise WorkConflict("Duplicate task key")
    for task in tasks:
        if not set(task["depends_on"]) <= keys:
            raise WorkConflict("Unknown prerequisite")
        graph.add(task["key"], *task["depends_on"])
    sequence = list(graph.static_order())
    by_key = {task["key"]: task for task in tasks}
    # A dependent task's target includes the time allotted to prerequisites.
    target_days = {}
    for key in sequence:
        task = by_key[key]
        target_days[key] = task["sla_days"] + max(
            (target_days[dependency] for dependency in task["depends_on"]),
            default=0,
        )
    orders = {}
    for task in tasks:
        order = WorkOrder(
            incident_id=grievance.incident_id,
            task_key=task["key"],
            department_id=task["department_id"],
            action=task["action"],
            status="BLOCKED" if task["depends_on"] else "READY",
            due_at=grievance.submitted_at + timedelta(days=target_days[task["key"]]),
            priority=grievance.priority,
            revision=1,
        )
        db.add(order)
        orders[task["key"]] = order
    db.flush()
    for task in tasks:
        for prerequisite in task["depends_on"]:
            db.add(
                TaskDependency(
                    incident_id=grievance.incident_id,
                    task_id=orders[task["key"]].id,
                    prerequisite_id=orders[prerequisite].id,
                )
            )
    # Local mock dispatch is recorded with the order in the same transaction.
    for order in orders.values():
        receipt = mock_dispatch(order)
        _audit(
            db,
            grievance.id,
            "AI_SYSTEM",
            correlation_id,
            "MOCK_DISPATCH",
            receipt["outcome"],
            f"{receipt['reference']} department {order.department_id}",
        )
    _events(
        db,
        grievance.incident_id,
        "WORK_PLAN_CREATED",
        {"work_order_ids": [str(order.id) for order in orders.values()]},
    )
    return list(orders.values())


def _locked(db, order_id):
    # Serialize state changes for the whole dependency graph.
    incident_id = db.scalar(
        select(WorkOrder.incident_id).where(WorkOrder.id == order_id)
    )
    if incident_id is None:
        raise WorkConflict("Work order unavailable")
    db.execute(select(Incident.id).where(Incident.id == incident_id).with_for_update())
    return db.scalars(
        select(WorkOrder)
        .where(WorkOrder.id == order_id)
        .execution_options(populate_existing=True)
    ).one()


def _authorize(actor, order):
    if not any(
        has_role(actor, role, order.department_id)
        for role in ("officer", "supervisor", "senior_officer")
    ):
        raise AccessDenied


def release_dependents(db: Session, completed: WorkOrder):
    """Unlock successors after the evidence service has completed a task."""
    if completed.status != "COMPLETED":
        raise WorkConflict("Verified completion required")
    db.flush()
    successors = db.scalars(
        select(WorkOrder)
        .join(TaskDependency, TaskDependency.task_id == WorkOrder.id)
        .where(TaskDependency.prerequisite_id == completed.id)
    )
    for order in successors:
        states = db.scalars(
            select(WorkOrder.status)
            .join(TaskDependency, TaskDependency.prerequisite_id == WorkOrder.id)
            .where(TaskDependency.task_id == order.id)
        )
        if order.status == "BLOCKED" and all(state == "COMPLETED" for state in states):
            order.status = "READY"
            order.revision += 1
            _events(
                db,
                order.incident_id,
                "WORK_ORDER_READY",
                {"work_order_id": str(order.id)},
            )


def transition(
    db: Session,
    actor: Principal,
    order_id: UUID,
    revision: int,
    status: str,
    correlation_id: str,
):
    order = _locked(db, order_id)
    _authorize(actor, order)
    if order.revision != revision:
        raise WorkConflict("Stale revision")
    allowed = {"READY": {"IN_PROGRESS"}}
    if status not in allowed.get(order.status, set()):
        raise WorkConflict("Invalid transition")
    prerequisites = db.scalars(
        select(WorkOrder.status)
        .join(TaskDependency, TaskDependency.prerequisite_id == WorkOrder.id)
        .where(TaskDependency.task_id == order.id)
    )
    if any(state != "COMPLETED" for state in prerequisites):
        raise WorkConflict("Prerequisites incomplete")
    order.status = status
    order.revision += 1
    _events(
        db,
        order.incident_id,
        "WORK_ORDER_STATUS",
        {"work_order_id": str(order.id), "status": status},
    )
    _audit(
        db,
        None,
        str(actor.user_id),
        correlation_id,
        "WORK_ORDER_STATUS",
        status,
        f"Work order {order.id}",
    )
    return order


def transfer(
    db: Session,
    actor: Principal,
    order_id: UUID,
    revision: int,
    destination: str,
    reason: str,
    correlation_id: str,
):
    order = _locked(db, order_id)
    _authorize(actor, order)
    if order.revision != revision or order.status not in {"READY", "BLOCKED"}:
        raise WorkConflict("Stale or progressed work order")
    if not reason.strip() or destination == order.department_id:
        raise WorkConflict("Transfer requires a different department and reason")
    from app.models.policy import Department

    if not db.get(Department, destination):
        raise WorkConflict("Unknown department")
    previous = set(
        db.scalars(select(Transfer.from_department).where(Transfer.task_id == order.id))
    )
    if destination in previous:
        order.status = "SENIOR_REVIEW"
        order.revision += 1
        _events(
            db,
            order.incident_id,
            "TRANSFER_LOOP_STOPPED",
            {"work_order_id": str(order.id)},
        )
        _audit(
            db,
            None,
            str(actor.user_id),
            correlation_id,
            "TRANSFER_LOOP_STOPPED",
            "SENIOR_REVIEW",
            f"Work order {order.id}",
        )
        return order
    db.add(
        Transfer(
            task_id=order.id,
            from_department=order.department_id,
            to_department=destination,
            actor_id=actor.user_id,
            reason=reason.strip(),
            revision=order.revision,
        )
    )
    order.department_id = destination
    order.owner_id = None
    order.revision += 1
    _events(
        db,
        order.incident_id,
        "WORK_ORDER_TRANSFERRED",
        {"work_order_id": str(order.id), "department_id": destination},
    )
    _audit(
        db,
        None,
        str(actor.user_id),
        correlation_id,
        "WORK_ORDER_TRANSFERRED",
        "TRANSFERRED",
        f"Work order {order.id}",
    )
    return order
