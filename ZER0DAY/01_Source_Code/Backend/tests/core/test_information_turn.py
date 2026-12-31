from unittest.mock import MagicMock

import pytest

from app.services.policy import registration


@pytest.mark.parametrize(
    "question",
    [
        "How do I get a water connection?",
        "Which documents are required for property tax?",
        "नवीन नळजोडणीसाठी कोणती कागदपत्रे लागतात?",
        "सीवर कनेक्शन कैसे मिलेगा?",
        "How do I file a complaint?",
        "I have a doubt about property tax payment",
    ],
)
def test_direct_question(question):
    assert registration.information_turn(question) == "information"


@pytest.mark.parametrize(
    "message",
    [
        "Can you fix the streetlight?",
        "There is a pothole at the main bus stand, can you help?",
        "Please register my complaint about the blocked drain.",
        "When will you repair our road?",
        "पाणी येत नाही, कृपया दुरुस्त करा",
        "मेरे घर के पास सड़क ठीक करें",
    ],
)
def test_requests_for_action(message):
    assert registration.information_turn(message) == "complaint"


def test_public_chat_searches_only_background_material(monkeypatch):
    monkeypatch.setattr(registration.settings, "mock_integrations", False)
    search = MagicMock(return_value=[])
    monkeypatch.setattr(registration.pipeline, "search", search)
    answer = registration.answer_information(MagicMock(), "What are the fees?", "en")
    assert "verify" in answer
    scopes = search.call_args.kwargs["scope"]
    assert len(scopes) == 6 and all("background" in scope for scope in scopes)


def test_public_answer_keeps_original_quote_and_source(monkeypatch):
    monkeypatch.setattr(registration.settings, "mock_integrations", False)
    monkeypatch.setattr(registration.pipeline, "search", lambda *_args, **_kwargs: [object()])
    monkeypatch.setattr(
        registration.answers,
        "answer",
        lambda *_: [{
            "quote": "पाणी पुरवठा वाहिनी गळती दुरुस्ती.",
            "title": "Reviewed water charter",
            "page": 3,
            "source": "https://example.gov.in/water.pdf",
        }],
    )
    monkeypatch.setattr(
        registration,
        "_public_translation",
        lambda quote, language: "Water pipeline leak repair.",
    )
    response = registration.answer_information(
        MagicMock(), "Which water complaints are listed?", "en"
    )
    assert "Water pipeline leak repair." in response
    assert "पाणी पुरवठा वाहिनी गळती दुरुस्ती." in response
    assert "https://example.gov.in/water.pdf" in response
