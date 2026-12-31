import os
from uuid import uuid4

import pymupdf
import pytest
from sqlalchemy import select
from test_intake import _build_complete_draft, confirm_body, setup  # noqa: F401

from app.agents.decision.agent import Proposal, Task
from app.core.auth import Identity
from app.core.config import settings
from app.models.identity import RoleGrant, User
from app.models.work_order import WorkOrder
from app.schemas.auth import Grant, Principal
from app.services import reviewer_pool
from app.services.evidence import verification
from app.services.identity import AccessDenied
from app.services.policy import registration
from app.services.work_orders import coordination

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires disposable PostgreSQL"
)


@pytest.mark.parametrize("resolved", [True, False])
def test_evidence_releases_dependency_and_rejects_reuse(
    setup,  # noqa: F811
    monkeypatch,
    tmp_path,
    resolved,
):  # noqa: F811
    client, db, actor = setup
    monkeypatch.setattr(settings, "intake_upload_dir", tmp_path)
    proposal = Proposal(
        category_id="C001",
        confidence=0.96,
        kind="field_work",
        sentiment="neutral",
        severity=3,
        urgency=3,
        affected_population=2,
        rationale="Synthetic issue",
        recommended_solution="Inspect",
        possible_cause=None,
        historical_ids=[],
        tasks=[
            Task(key="inspect", category_id="C001", action="Inspect", depends_on=[]),
            Task(
                key="repair",
                category_id="C001",
                action="Repair",
                depends_on=["inspect"],
            ),
        ],
    )
    monkeypatch.setattr(
        registration,
        "prepare",
        lambda *args: registration.Advice(
            proposal=proposal, vector=[1.0] + [0.0] * 383
        ),
    )
    actor[0] = Identity(f"supabase:{uuid4()}", True)
    sid, revision, version = _build_complete_draft(client, db, monkeypatch, actor)
    response = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, revision, version, str(uuid4())),
    )
    assert response.status_code == 200
    orders = {o.task_key: o for o in db.scalars(select(WorkOrder))}
    users = [User(subject=f"supabase:{uuid4()}") for _ in range(3)]
    db.add_all(users)
    db.flush()
    dept = orders["inspect"].department_id
    officer = Principal(
        user_id=users[0].id,
        guest=False,
        grants=(Grant(role="officer", department_id=dept),),
    )
    supervisor = Principal(
        user_id=users[1].id,
        guest=False,
        grants=(Grant(role="reviewer", department_id=None),),
    )
    other = Principal(
        user_id=users[2].id,
        guest=False,
        grants=(Grant(role="reviewer", department_id=None),),
    )
    db.add_all(RoleGrant(user_id=user.id, role="reviewer") for user in users[1:])
    db.flush()
    monkeypatch.setattr(reviewer_pool, "choice", lambda eligible: supervisor.user_id)
    doc = pymupdf.open()
    page = doc.new_page(width=120, height=100)
    page.draw_rect(pymupdf.Rect(10, 10, 70, 80), fill=(0.2, 0.5, 0.8))
    content = page.get_pixmap().tobytes("png")
    first = orders["inspect"]
    from app.api.work_orders import intelligence

    briefing = intelligence(first.id, officer, db)[0]
    assert (
        briefing.recommended_solution == "Inspect"
        and briefing.sla
        and briefing.confidence == 0.96
    )
    coordination.transition(db, officer, first.id, 1, "IN_PROGRESS", "test")
    evidence = verification.submit(
        db, officer, first.id, 2, content, "image/png", None, None, False, "test"
    )
    with pytest.raises(AccessDenied):
        verification.review(
            db, officer, first.id, evidence.id, 3, True, "Reviewed", "test"
        )
    with pytest.raises(AccessDenied):
        verification.review(
            db, other, first.id, evidence.id, 3, True, "Reviewed", "test"
        )
    assert reviewer_pool.ASSIGNED_REVIEWER not in reviewer_pool.public_assessment(
        evidence.assessment
    )
    verification.review(
        db, supervisor, first.id, evidence.id, 3, True, "Reviewed", "test"
    )
    assert first.status == "COMPLETED"
    assert orders["repair"].status == "READY"
    second = orders["repair"]
    coordination.transition(
        db, officer, second.id, second.revision, "IN_PROGRESS", "test"
    )
    reused = verification.submit(
        db,
        officer,
        second.id,
        second.revision,
        content,
        "image/png",
        None,
        None,
        False,
        "test",
    )
    assert "EXACT_REUSE" in reused.assessment["flags"]
    with pytest.raises(coordination.WorkConflict):
        verification.review(
            db,
            supervisor,
            second.id,
            reused.id,
            second.revision,
            True,
            "Reviewed",
            "test",
        )

    verification.review(
        db, supervisor, second.id, reused.id, second.revision, False, "Replace", "test"
    )
    page.draw_rect(pymupdf.Rect(75, 15, 110, 85), fill=(0.9, 0.2, 0.1))
    after = verification.submit(
        db,
        officer,
        second.id,
        second.revision,
        page.get_pixmap().tobytes("png"),
        "image/png",
        None,
        None,
        False,
        "test",
    )
    with pytest.raises(coordination.WorkConflict):
        verification.review(
            db,
            supervisor,
            second.id,
            after.id,
            second.revision,
            True,
            "Override",
            "test",
        )
    verification.review(
        db, supervisor, second.id, after.id, second.revision, False, "Replace", "test"
    )
    page = doc.new_page(width=120, height=100)
    for x in range(0, 120, 20):
        page.draw_rect(pymupdf.Rect(x, 0, x + 9, 100), fill=(0, 0, 0))
    after = verification.submit(
        db,
        officer,
        second.id,
        second.revision,
        page.get_pixmap().tobytes("png"),
        "image/png",
        None,
        None,
        False,
        "test",
    )
    verification.review(
        db, supervisor, second.id, after.id, second.revision, True, "Verified", "test"
    )
    db.commit()
    path = "/api/citizen/cases/" + response.json()["reference"]
    owner = actor[0]
    actor[0] = Identity(f"supabase:{uuid4()}", True)
    assert client.get(path).status_code == 404
    actor[0] = owner
    case = client.get(path).json()
    assert case["status"] == "AWAITING_CONFIRMATION"
    body = {"revision": case["revision"], "resolved": resolved}
    result = client.post(path + "/feedback", json=body)
    assert result.status_code == 200, result.text
    assert result.json()["status"] in (
        {"CLOSED"} if resolved else {"HUMAN_REVIEW", "REGISTERED", "ESCALATED"}
    )
    assert client.post(path + "/feedback", json=body).json() == result.json()
    assert (
        client.post(
            path + "/feedback", json=body | {"resolved": not resolved}
        ).status_code
        == 409
    )


def test_negative_assessment_blocks_override():
    assert verification.approval_block(
        {
            "visual": {
                "observations": ["synthetic"],
                "concerns": ["no repair"],
                "repair_demonstrated": True,
            }
        }
    )
    assert verification.approval_block(
        {
            "visual": {
                "observations": ["unknown"],
                "concerns": [],
                "repair_demonstrated": False,
            }
        }
    )


@pytest.mark.parametrize("outcome", ["accepted", "disputed", "withdrawn"])
def test_information_feedback(setup, monkeypatch, outcome):  # noqa: F811
    from datetime import datetime, timezone

    from app.models.knowledge import KnowledgeChunk, KnowledgeDocument
    from app.models.policy import CategoryPolicy

    client, db, actor = setup
    sid, rev, version = _build_complete_draft(
        client, db, monkeypatch, actor, "What is the service information?"
    )
    cat = db.scalar(select(CategoryPolicy).where(CategoryPolicy.category_id == "C001"))
    cat.default_priority = "LOW"
    now = datetime.now(timezone.utc)
    doc = KnowledgeDocument(
        id=uuid4(),
        issuer="Test",
        title="Demo",
        source="https://example.org/demo",
        version="1",
        scope="Maharashtra:RTS:information:C001",
        effective_date=now.date(),
        approved_at=now,
    )
    db.add(doc)
    db.flush()
    quote = "Test service information."
    db.add(
        KnowledgeChunk(
            document_id=doc.id,
            chunk_number=1,
            page_start=1,
            page_end=1,
            model_version="test",
            content=quote,
            embedding=[1.0] * 384,
        )
    )
    citation = dict(
        document_id=str(doc.id),
        chunk_number=1,
        page=1,
        source=doc.source,
        title=doc.title,
        version=doc.version,
        quote=quote,
    )
    db.commit()
    proposal = Proposal(
        category_id="C001",
        confidence=0.97,
        kind="information",
        sentiment="neutral",
        severity=1,
        urgency=1,
        affected_population=1,
        rationale="Information request",
        recommended_solution="Read guidance",
        possible_cause=None,
        historical_ids=[],
        tasks=[],
    )
    monkeypatch.setattr(
        registration,
        "prepare",
        lambda *args: registration.Advice(proposal=proposal, citations=[citation]),
    )
    receipt = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, rev, version, str(uuid4())),
    ).json()
    assert receipt["status"] == "AWAITING_CONFIRMATION"
    path = "/api/citizen/cases/" + receipt["reference"]
    case = client.get(path).json()
    assert case["information_answer"][0]["quote"] == quote and case["updates"]
    if outcome == "withdrawn":
        doc.scope = "Maharashtra:RTS:background"
        db.commit()
    body = {"revision": case["revision"], "resolved": outcome != "disputed"}
    for _ in range(2):
        result = client.post(path + "/feedback", json=body).json()
        assert result["status"] == (
            "CLOSED" if outcome == "accepted" else "HUMAN_REVIEW"
        )

    from app.models.audit_outbox import Event

    assert len(
        db.scalars(select(Event).where(Event.event_type == "RESOLUTION_WEBHOOK")).all()
    ) == int(outcome == "accepted")
