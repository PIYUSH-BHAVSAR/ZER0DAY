"""Validate advisory plans against the active policy at registration."""

from dataclasses import dataclass
from graphlib import CycleError, TopologicalSorter

from pydantic import BaseModel, ConfigDict, Field, PositiveFloat, model_validator

from app.agents.decision.agent import Proposal
from app.models.policy import CategoryPolicy
from app.schemas.intake import Draft

PRIORITIES = ("LOW", "MEDIUM", "HIGH", "CRITICAL")


class DecisionRules(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    # Prototype defaults. The versioned policy can override these settings.
    min_confidence: float = Field(default=0.8, ge=0, le=1)
    weights: tuple[PositiveFloat, PositiveFloat, PositiveFloat] = (0.5, 0.3, 0.2)
    additional_categories: dict[str, list[str]] = Field(default_factory=dict)

    @model_validator(mode="after")
    def normalized(self):
        if abs(sum(self.weights) - 1) > 1e-6:
            raise ValueError("Priority weights must sum to one")
        return self


@dataclass(frozen=True)
class Decision:
    priority: str
    reason: str | None
    details: dict

    @property
    def status(self):
        if not self.reason and self.details.get("information_answer"):
            return "AWAITING_CONFIRMATION"
        return "HUMAN_REVIEW" if self.reason else "REGISTERED"


def required_missing(category: CategoryPolicy, draft: Draft) -> bool:
    fields = draft.model_dump()
    for key in category.required_fields:
        value = fields.get(key, draft.custom_fields.get(key))
        if (
            value is None
            or value == []
            or value == {}
            or (isinstance(value, str) and not value.strip())
        ):
            return True
    return False


def evaluate(
    draft: Draft,
    categories: dict[str, CategoryPolicy],
    rules: DecisionRules,
    proposal: Proposal | None,
    history_ids: list[str],
    citations: list[dict],
    *,
    unavailable_reason: str = "DECISION_UNAVAILABLE",
) -> Decision:
    category = categories[draft.category_id_suggestion]
    baseline = category.default_priority
    if category.sensitive or category.identity_hiding:
        return Decision(baseline, "RESTRICTED_CATEGORY", {})
    if required_missing(category, draft):
        return Decision(baseline, "REQUIRED_FIELDS_MISSING", {})
    if proposal is None:
        return Decision(baseline, unavailable_reason, {})

    details = {
        "confidence": proposal.confidence,
        "minimum_confidence": rules.min_confidence,
        "suggested_category": proposal.category_id,
        "auto_resolution_allowed": category.auto_resolution_allowed,
    }
    if proposal.category_id != category.category_id:
        return Decision(baseline, "CATEGORY_CONFLICT", details)
    if proposal.confidence < rules.min_confidence or proposal.kind == "uncertain":
        return Decision(baseline, "UNCERTAIN_CLASSIFICATION", details)
    if not set(proposal.historical_ids).issubset(history_ids):
        return Decision(baseline, "UNKNOWN_PRECEDENT", details)

    impact = (proposal.severity, proposal.urgency, proposal.affected_population)
    score = round(
        sum(value * weight for value, weight in zip(impact, rules.weights)), 3
    )
    # The policy default is a floor. Maximum severity overrides the weighted score.
    rank = 3 if proposal.severity == 5 else sum(score >= cut for cut in (2, 3, 4.5))
    priority = PRIORITIES[max(rank, PRIORITIES.index(baseline))]
    details.update(
        severity=proposal.severity,
        urgency=proposal.urgency,
        affected_population=proposal.affected_population,
        score=score,
        weights=list(rules.weights),
        default_priority=baseline,
        critical_override=proposal.severity == 5,
        kind=proposal.kind,
        sentiment=proposal.sentiment,
        rationale=proposal.rationale,
        historical_ids=proposal.historical_ids,
    )
    if proposal.kind == "information":
        if proposal.tasks:
            return Decision(priority, "CONFLICTING_PLAN", details)
        details["background_citations"] = citations
        if not category.auto_resolution_allowed:
            return Decision(priority, "AUTO_RESOLUTION_DISABLED", details)
        reason = "BACKGROUND_ONLY" if citations else "NO_VERIFIED_SOURCE"
        return Decision(priority, reason, details)

    tasks = proposal.tasks
    keys = {task.key for task in tasks}
    if len(keys) != len(tasks) or category.category_id not in {
        t.category_id for t in tasks
    }:
        return Decision(priority, "INVALID_PLAN", details)
    allowed = {
        category.category_id,
        *rules.additional_categories.get(category.category_id, []),
    }
    plan = []
    graph = TopologicalSorter()
    for task in tasks:
        owner = categories.get(task.category_id)
        if (
            task.category_id not in allowed
            or owner is None
            or owner.sensitive
            or owner.identity_hiding
            or required_missing(owner, draft)
            or not owner.default_assignee.strip()
            or owner.sla_days <= 0
            or not owner.responsible_department_id
            or not set(task.depends_on) <= keys
        ):
            return Decision(priority, "INVALID_PLAN", details)
        graph.add(task.key, *task.depends_on)
        plan.append(
            {
                **task.model_dump(),
                "department_id": owner.responsible_department_id,
                "assignee": owner.default_assignee,
                "sla_days": owner.sla_days,
            }
        )
    try:
        graph.prepare()
    except CycleError:
        return Decision(priority, "CYCLIC_PLAN", details)
    details.update(
        tasks=plan,
        recommended_solution=proposal.recommended_solution,
        possible_cause=proposal.possible_cause,
    )
    return Decision(priority, None, details)
