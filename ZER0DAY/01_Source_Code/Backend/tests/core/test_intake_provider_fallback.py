from pydantic import SecretStr

from app.agents.intake.agent import Change, Extraction, extract
from app.integrations.ai import workflow
from app.schemas.intake import Draft


def test_intake_uses_groq_when_gemini_is_unavailable(monkeypatch):
    monkeypatch.setattr(workflow.settings, "groq_api_key", SecretStr("test"))
    attempts = []

    def generate(provider, messages, schema):
        attempts.append(provider)
        if provider == "gemini":
            raise workflow.ModelUnavailable("Temporary provider failure")
        return Extraction(changes=[Change(field="description", value="Road pothole")])

    monkeypatch.setattr(workflow, "generate", generate)
    draft = Draft.model_construct(attachments=[], custom_fields={})
    result = extract(draft, None, "Road pothole", [], "intake-fallback-test")
    assert attempts == ["gemini", "groq"]
    assert result.changes[0].value == "Road pothole"
