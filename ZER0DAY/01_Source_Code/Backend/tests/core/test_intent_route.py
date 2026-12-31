from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from app.api import intake
from app.main import app
from app.services.intake import intent


def test_emergency_is_public_and_does_not_call_classifier(monkeypatch):
    monkeypatch.setattr(
        intake, "classify", lambda *_: (_ for _ in ()).throw(AssertionError("model called"))
    )
    monkeypatch.setattr(intent, "generate_structured", lambda *_args, **_kwargs: intent.EmergencyMessage(
        message="Call now. This chat cannot dispatch help."
    ))
    with TestClient(app, raise_server_exceptions=True) as client:
        response = client.post(
            "/api/intake/route",
            json={"text": "Someone is unconscious. Send an ambulance.", "language": "en"},
        )
    assert response.status_code == 200
    body = response.json()
    assert body["intent"] == "emergency"
    assert [item["href"] for item in body["contacts"]] == ["tel:112", "tel:108"]
    assert all(item["source"].startswith("https://") for item in body["contacts"])
    assert "cannot dispatch" in body["message"]


def test_emergency_rules_cover_three_languages_without_misrouting_leak():
    assert intent.emergency_kinds("There is a fire in the building") == ["fire"]
    assert intent.emergency_kinds("there is fire in this area") == ["fire"]
    assert intent.emergency_kinds("How do I apply for a fire NOC?") == []
    assert intent.emergency_kinds("मुझे बिजली का झटका लगा") == ["rescue"]
    assert intent.emergency_kinds("रुग्णवाहिका हवी, व्यक्ती बेशुद्ध आहे") == ["medical"]
    assert intent.emergency_kinds("A water pipe is leaking near the road") == []


def test_combined_threats_return_multiple_relevant_call_links():
    kinds = intent.emergency_kinds("There is a fire in the building and someone injured")
    guidance = intent.emergency_guidance(kinds, "en")
    assert [item["number"] for item in guidance["contacts"]] == ["112", "108", "101"]
    assert all(item["href"] == f"tel:{item['number']}" for item in guidance["contacts"])
    assert all(item["source"].startswith("https://") for item in guidance["contacts"])


def test_specific_helplines_and_deduplication():
    cases = {
        "A child in danger, being attacked": ["112", "100", "1098"],
        "A woman in danger from domestic violence": ["112", "100", "181", "1091"],
        "Road accident, someone injured": ["112", "108", "1073"],
        "Cyber fraud stole my money online": ["112", "1930"],
        "Pregnant woman in labour, medical emergency": ["112", "108", "102"],
    }
    for message, expected in cases.items():
        numbers = [x["number"] for x in intent.emergency_guidance(
            intent.emergency_kinds(message), "en"
        )["contacts"]]
        assert numbers == expected
        assert len(numbers) == len(set(numbers))


def test_model_cannot_invent_emergency_number(monkeypatch):
    monkeypatch.setattr(intent, "generate_structured", lambda *_args, **_kwargs: intent.EmergencyMessage(
        message="Call 999 for help"
    ))
    guidance = intent.emergency_guidance(["medical"], "en", "test")
    assert "999" not in guidance["message"]
    assert [item["number"] for item in guidance["contacts"]] == ["112", "108"]


def test_model_classifies_information_and_complaint(monkeypatch):
    def generate(messages, schema, **kwargs):
        value = messages[-1][1]
        return schema(intent="information" if "documents" in value else "complaint")

    monkeypatch.setattr(intent, "generate_structured", generate)
    assert intent.classify("Which documents are needed?", "en", "test") == "information"
    assert intent.classify("Can you fix this leak?", "en", "test") == "complaint"


def test_model_failure_keeps_citizen_in_complaint_flow(monkeypatch):
    monkeypatch.setattr(
        intent,
        "generate_structured",
        lambda *_args, **_kwargs: (_ for _ in ()).throw(RuntimeError("provider unavailable")),
    )
    assert intent.classify("A drain is blocked", "en", "test") == "complaint"


def test_public_information_and_complaint_routes(monkeypatch):
    # The route opens a session even though retrieval is stubbed.
    monkeypatch.setattr(intake, "engine", lambda: create_engine("sqlite://"))
    monkeypatch.setattr(
        intake,
        "classify",
        lambda text, *_: "information" if "documents" in text else "complaint",
    )
    monkeypatch.setattr(
        intake, "answer_information", lambda *_: "Water charter, p. 2 — https://example.gov.in/charter"
    )
    with TestClient(app) as client:
        information = client.post(
            "/api/intake/route",
            json={"text": "Which documents are needed?", "language": "en"},
        )
        complaint = client.post(
            "/api/intake/route",
            json={"text": "There is a leaking pipe", "language": "en"},
        )
    assert information.status_code == 200
    assert information.json()["intent"] == "information"
    assert information.json()["message"].endswith("https://example.gov.in/charter")
    assert complaint.status_code == 200
    assert complaint.json() == {
        "intent": "complaint", "message": None, "contacts": []
    }


def test_emergency_only_skips_model_and_documents_for_routine_report(monkeypatch):
    monkeypatch.setattr(
        intake, "classify", lambda *_: (_ for _ in ()).throw(AssertionError("classifier called"))
    )
    with TestClient(app) as client:
        response = client.post(
            "/api/intake/route",
            json={"text": "A water pipe is leaking", "language": "en", "emergency_only": True},
        )
    assert response.status_code == 200
    assert response.json()["intent"] == "complaint"
