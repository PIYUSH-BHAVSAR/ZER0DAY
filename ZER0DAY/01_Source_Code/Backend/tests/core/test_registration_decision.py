from types import SimpleNamespace
from unittest.mock import MagicMock, Mock
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.agents.decision.agent import Proposal, Task
from app.models.audit_outbox import AuditLog
from app.models.conversation import ConversationSession
from app.models.grievance import Grievance, Review
from app.models.policy import CategoryPolicy, PolicyVersion
from app.schemas.auth import Principal
from app.schemas.intake import Confirmation, Draft
from app.services.intake import conversation
from app.services.policy import registration
from app.services.policy.decision import DecisionRules, evaluate


@pytest.fixture
def draft():
    return Draft(
        original_text=None,
        description="A broken water pipe damaged the road.",
        locality="Nanded",
        taluka="Nanded",
        category_id_suggestion="pipe",
        duration=None,
        urgency="high",
        severity=None,
        affected_population=None,
        attachments=[],
        custom_fields={},
    )


@pytest.fixture
def categories():
    return {
        key: CategoryPolicy(
            category_id=key,
            category=key,
            subcategory="repair",
            responsible_department_id=dept,
            default_assignee="Duty officer",
            default_priority="MEDIUM",
            sla_days=3,
            required_fields=[],
            sensitive=False,
            identity_hiding=False,
            auto_resolution_allowed=False,
        )
        for key, dept in (("pipe", "water"), ("pothole", "roads"))
    }


@pytest.fixture
def proposal():
    return Proposal(
        category_id="pipe",
        confidence=0.95,
        kind="field_work",
        sentiment="concerned",
        severity=4,
        urgency=4,
        affected_population=2,
        rationale="Water is leaking.",
        recommended_solution="Inspect the leak",
        possible_cause=None,
        historical_ids=[],
        tasks=[
            Task(key="repair", category_id="pipe", action="Repair pipe", depends_on=[])
        ],
    )


def test_server_resolves_task_owners_and_priority(draft, categories, proposal):
    proposal.tasks.append(
        Task(
            key="surface",
            category_id="pothole",
            action="Resurface",
            depends_on=["repair"],
        )
    )
    assert (
        evaluate(draft, categories, DecisionRules(), proposal, [], []).status
        == "HUMAN_REVIEW"
    )
    rules = DecisionRules(additional_categories={"pipe": ["pothole"]})
    decision = evaluate(draft, categories, rules, proposal, [], [])
    assert decision.status == "REGISTERED"
    assert decision.priority == "HIGH"
    assert decision.details["score"] == 3.6
    assert [t["department_id"] for t in decision.details["tasks"]] == ["water", "roads"]
    proposal.tasks[0].depends_on = ["surface"]
    assert evaluate(draft, categories, rules, proposal, [], []).reason == "CYCLIC_PLAN"


@pytest.mark.parametrize(
    "issue",
    [
        "confidence",
        "conflict",
        "unknown_id",
        "sensitive",
        "identity_hiding",
        "missing",
        "assignee",
        "dependency",
        "duplicate",
        "no_plan",
        "untrusted_history",
    ],
)
def test_invalid_proposal_never_routes(issue, draft, categories, proposal):
    category = categories["pipe"]
    if issue == "confidence":
        proposal.confidence = 0.4
    elif issue == "conflict":
        proposal.category_id = "pothole"
    elif issue == "unknown_id":
        proposal.category_id = "unknown"
    elif issue in {"sensitive", "identity_hiding"}:
        setattr(category, issue, True)
    elif issue == "missing":
        category.required_fields = ["meter_number"]
    elif issue == "assignee":
        category.default_assignee = " "
    elif issue == "dependency":
        proposal.tasks[0].depends_on = ["missing"]
    elif issue == "duplicate":
        proposal.tasks *= 2
    elif issue == "no_plan":
        proposal.tasks = []
    else:
        proposal.historical_ids = ["invented"]
    decision = evaluate(draft, categories, DecisionRules(), proposal, [], [])
    assert decision.status == "HUMAN_REVIEW"
    assert "tasks" not in decision.details


def test_priority_floor_and_override(draft, categories, proposal):
    proposal.severity = proposal.urgency = proposal.affected_population = 1
    assert (
        evaluate(draft, categories, DecisionRules(), proposal, [], []).priority
        == "MEDIUM"
    )
    proposal.severity = 5
    assert (
        evaluate(draft, categories, DecisionRules(), proposal, [], []).priority
        == "CRITICAL"
    )
    with pytest.raises(ValidationError):
        DecisionRules(weights=(1, 1, 1))
    with pytest.raises(ValidationError):
        Proposal.model_validate({**proposal.model_dump(), "close": True})


def test_information_is_reviewed_with_citations(
    draft, categories, proposal, monkeypatch
):
    db = MagicMock()
    monkeypatch.setattr(registration.settings, "mock_integrations", False)
    monkeypatch.setattr(registration, "directory", lambda *args: categories)
    monkeypatch.setattr(registration.historical, "search", Mock(return_value=[]))
    proposal.kind = "information"
    proposal.tasks = []
    monkeypatch.setattr(registration, "propose", Mock(return_value=proposal))
    evidence = SimpleNamespace(content="Demo text", similarity=0.9)
    db.scalars.return_value.all.return_value = ["NWCMC:Water:background-snapshot"]
    monkeypatch.setattr(registration.pipeline, "search", Mock(return_value=[evidence]))
    citation = {"document_id": "test", "page": 2, "quote": "Demo text"}
    monkeypatch.setattr(registration.answers, "answer", Mock(return_value=[citation]))
    version = PolicyVersion(id=uuid4(), configuration={})
    advice = registration.prepare(db, draft, version.id, "test")
    decision = registration.decide(db, version, categories["pipe"], draft, advice)
    assert decision.status == "HUMAN_REVIEW"
    assert decision.details["background_citations"] == [citation]
    grievance = Grievance(id=uuid4(), version_id=version.id)
    registration.record(db, grievance, decision, advice, "test")
    review, audit = [call.args[0] for call in db.add.call_args_list]
    assert isinstance(review, Review) and review.reason == "AUTO_RESOLUTION_DISABLED"
    assert isinstance(audit, AuditLog) and audit.retrieved_ids["municipal"] == ["test"]
    categories["pipe"].auto_resolution_allowed = True
    assert (
        registration.decide(db, version, categories["pipe"], draft, advice).reason
        == "BACKGROUND_ONLY"
    )


def test_private_report_bypasses_providers_and_outage_routes_to_review(
    draft, categories, monkeypatch
):
    db = MagicMock()
    monkeypatch.setattr(registration.settings, "mock_integrations", False)
    monkeypatch.setattr(registration, "directory", lambda *args: categories)
    history = Mock(side_effect=RuntimeError("unavailable"))
    monkeypatch.setattr(registration.historical, "search", history)
    category = categories["pipe"]
    category.identity_hiding = True
    assert registration.prepare(db, draft, uuid4(), "test").proposal is None
    history.assert_not_called()
    category.identity_hiding = False
    advice = registration.prepare(db, draft, uuid4(), "test")
    assert advice.failure == "EVIDENCE_OR_MODEL_UNAVAILABLE"
    assert (
        evaluate(draft, categories, DecisionRules(), advice.proposal, [], []).status
        == "HUMAN_REVIEW"
    )


def test_confirm_and_replay_with_decision(draft, categories, proposal, monkeypatch):
    monkeypatch.setattr(conversation, "publish", Mock())
    db = MagicMock()
    actor = Principal(user_id=uuid4(), guest=True)
    session = ConversationSession(
        id=uuid4(),
        citizen_id=actor.user_id,
        channel="web",
        revision=1,
        schema_version=1,
        draft={"draft": draft.model_dump()},
    )
    body = Confirmation(
        revision=1, schema_version=1, client_submission_id=uuid4(), confirmed=True
    )
    user = SimpleNamespace(active=True)
    policy = PolicyVersion(id=uuid4(), sequence=1, configuration={})
    db.scalar.side_effect = [user, session, None, policy, categories["pipe"]] * 2
    db.execute.side_effect = [
        [(categories["pipe"], "Sample: Nanded; Mudkhed")] for _ in range(2)
    ]
    db.scalars.return_value = [uuid4()]
    monkeypatch.setattr(registration.settings, "mock_integrations", False)
    monkeypatch.setattr(registration.historical, "search", Mock(return_value=[]))
    generate = Mock(return_value=proposal)
    monkeypatch.setattr(registration, "propose", generate)
    monkeypatch.setattr(registration, "embed", Mock(return_value=[[0.1] * 384]))
    monkeypatch.setattr(
        conversation, "attach",
        Mock(return_value=SimpleNamespace(
            incident_id=uuid4(), reason="NEW_INCIDENT", similarity=None
        )),
    )
    monkeypatch.setattr(conversation, "issue_tracking", Mock(return_value="demo"))

    def assign_id():
        grievance = db.add.call_args.args[0]
        grievance.id = uuid4()

    db.flush.side_effect = assign_id
    result = conversation.confirm(db, actor, str(session.id), body, "test")
    grievance, audit = [call.args[0] for call in db.add.call_args_list]
    assert result.status == "REGISTERED"
    assert grievance.priority_inputs["decision"]["tasks"][0]["department_id"] == "water"
    assert len(grievance.priority_inputs["decision"]["candidate_incident_ids"]) == 1
    assert audit.grievance_id == grievance.id
    grievance.submitted_at = result.submitted_at
    db.scalar.side_effect = [user, session, grievance]
    again = conversation.confirm(db, actor, str(session.id), body, "retry")
    assert again.grievance_id == result.grievance_id and again.tracking_secret is None
    generate.assert_called_once()
    assert db.add.call_count == 2


def test_unverified_department_scope_skips_inference(draft, categories, monkeypatch):
    db = MagicMock()
    db.execute.return_value = [(categories["pipe"], "Sample: Mudkhed; Loha")]
    monkeypatch.setattr(registration.settings, "mock_integrations", False)
    generate = Mock()
    monkeypatch.setattr(registration, "propose", generate)
    policy = PolicyVersion(id=uuid4(), configuration={})
    advice = registration.prepare(db, draft, policy.id, "test")
    result = registration.decide(db, policy, categories["pipe"], draft, advice)
    assert result.reason == "JURISDICTION_UNVERIFIED"
    assert result.priority == categories["pipe"].default_priority
    generate.assert_not_called()


def test_policy_change_during_inference_aborts_registration(
    draft, categories, monkeypatch
):
    db = MagicMock()
    before = PolicyVersion(id=uuid4())
    after = PolicyVersion(id=uuid4())
    monkeypatch.setattr(
        conversation,
        "_validate_confirmation",
        Mock(
            side_effect=[
                (Mock(), version, draft, categories["pipe"])
                for version in (before, after)
            ]
        ),
    )
    monkeypatch.setattr(
        registration, "prepare", Mock(return_value=registration.Advice())
    )
    with pytest.raises(conversation.IntakeError) as caught:
        conversation.confirm(db, Mock(), "draft", Mock(), "test")
    assert caught.value.status == 409
    db.add.assert_not_called()
