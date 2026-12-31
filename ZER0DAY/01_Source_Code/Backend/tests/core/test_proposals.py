import json
import re

import pytest
from pydantic import ValidationError

from app.main import app
from app.schemas.auth import AuthError
from app.schemas.intake import Confirmation, Message, SessionView
from app.schemas.notifications import DeliveryEvent
from app.schemas.public import PublicIssue
from app.schemas.work_order import WorkOrder
from scripts.proposed_api import OUTPUT, PORTS, ROUTES, build

FIXTURES = OUTPUT.parent / "fixtures"


def example(name):
    return json.loads((FIXTURES / (name + ".json")).read_text(encoding="utf8"))


def test_generated_contract():
    spec = build()
    assert spec == json.loads(OUTPUT.read_text(encoding="utf8"))
    assert spec["paths"].keys().isdisjoint(app.openapi()["paths"])
    assert len(spec["paths"]) == len(ROUTES)
    for ref in re.findall(r'"\$ref": "([^"]+)"', json.dumps(spec)):
        assert ref.startswith("#/components/schemas/")
        assert ref.split("/")[-1] in spec["components"]["schemas"]
    for path, methods in spec["paths"].items():
        for op in methods.values():
            assert op["x-implemented"] is False
            assert bool(op["security"]) != path.startswith("/api/public/")
            assert {
                param["name"] for param in op["parameters"] if param["in"] == "path"
            } == set(re.findall(r"{(\w+)}", path))


def test_all_examples_and_coverage():
    models = [AuthError, Message, SessionView, *PORTS]
    for _, _, body, result, _ in ROUTES:
        models.append(result)
        if body:
            models.append(body)
    by_name = {re.sub(r"[\[\]]", "_", model.__name__): model for model in models}
    covered = set()
    for path in FIXTURES.glob("*/*.json"):
        name = path.name.split(".")[0]
        by_name[name].model_validate_json(path.read_bytes(), strict=True)
        covered.add(name)
    assert covered == set(by_name)


def test_vertical_slice():
    initial = example("citizen/SessionView.incomplete")
    review = example("citizen/SessionView")
    confirm = example("citizen/Confirmation")
    assert (
        initial["session_id"]
        == review["session_id"]
        == example("citizen/Message.followup")["session_id"]
    )
    assert initial["revision"] < review["revision"] == confirm["revision"]
    assert (
        review["ready_to_confirm"]
        and review["schema_version"] == confirm["schema_version"]
    )
    receipt = example("citizen/Receipt")
    case = example("citizen/CaseView")
    assert receipt["reference"] == case["reference"]
    assert (
        receipt["grievance_id"]
        == case["grievance_id"]
        == example("citizen/DeliveryEvent")["grievance_id"]
    )
    task = example("department/Page_WorkOrder_")["items"][0]
    assert task["department_id"] == case["department"]["department_id"]
    assert task["incident_id"] == example("department/Incident")["incident_id"]
    assert task["version"] == example("department/Progress")["expected_version"]
    assert task["version"] < example("department/WorkResult")["task"]["version"]


@pytest.mark.parametrize(
    "model,name,changes",
    [
        (Message, "citizen/Message", {"citizen_id": "impersonation"}),
        (Message, "citizen/Message", {"channel": "ivr"}),
        (Message, "citizen/Message", {"text": " "}),
        (Confirmation, "citizen/Confirmation", {"confirmed": False}),
        (Confirmation, "citizen/Confirmation", {"confirmed": 1}),
        (Confirmation, "citizen/Confirmation", {"revision": 0}),
        (SessionView, "citizen/SessionView.incomplete", {"ready_to_confirm": True}),
        (DeliveryEvent, "citizen/DeliveryEvent", {"due_at": "2026-12-30T10:00:00"}),
        (
            WorkOrder,
            "department/Page_WorkOrder_.blocked",
            {"allowed_actions": ["START"]},
        ),
        (PublicIssue, "public/Page_PublicIssue_", {"grievance_id": "private"}),
        (PublicIssue, "public/Page_PublicIssue_", {"latitude": 12}),
        (PublicIssue, "public/Page_PublicIssue_", {"description": "private"}),
    ],
)
def test_reject_unsafe_payload(model, name, changes):
    payload = example(name)
    if "items" in payload:
        payload = payload["items"][0]
    with pytest.raises(ValidationError):
        model.model_validate_json(json.dumps(payload | changes))
