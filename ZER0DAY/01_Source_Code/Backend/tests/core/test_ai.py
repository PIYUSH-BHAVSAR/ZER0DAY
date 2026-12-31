from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from pydantic import BaseModel, SecretStr

from app.integrations.ai import providers, workflow
from app.integrations.observability import tracing


class Sample(BaseModel):
    category: str


@pytest.mark.parametrize(
    "retryable", [providers.ModelUnavailable, providers.InvalidModelOutput]
)
def test_fallback(monkeypatch, retryable):
    monkeypatch.setattr(workflow.settings, "groq_api_key", SecretStr("test"))
    call = Mock(side_effect=[retryable(), Sample(category="water")])
    monkeypatch.setattr(workflow, "generate", call)
    assert workflow.generate_structured([], Sample, text_only=True).category == "water"
    assert [entry.args[0] for entry in call.call_args_list] == ["gemini", "groq"]


@pytest.mark.parametrize(
    "text_only,error", [(False, providers.ModelUnavailable), (True, ValueError)]
)
def test_does_not_fallback(monkeypatch, text_only, error):
    monkeypatch.setattr(workflow.settings, "groq_api_key", SecretStr("test"))
    call = Mock(side_effect=error())
    monkeypatch.setattr(workflow, "generate", call)
    with pytest.raises(error):
        workflow.generate_structured([], Sample, text_only=text_only)
    assert call.call_count == 1


@pytest.mark.parametrize("provider", ["gemini", "groq"])
def test_structured_adapter(monkeypatch, provider):
    model = Mock()
    model.with_structured_output.return_value.invoke.return_value = {
        "raw": SimpleNamespace(usage_metadata={"input_tokens": 10, "output_tokens": 2}),
        "parsed": Sample(category="water"),
        "parsing_error": None,
    }
    monkeypatch.setattr(providers, "client", lambda _: model)
    assert providers.generate(provider, [], Sample).category == "water"
    options = model.with_structured_output.call_args.kwargs
    assert options["method"] == "json_schema"
    assert options.get("strict") == (True if provider == "groq" else None)


def test_observability_flag(monkeypatch):
    tracing.tracer.cache_clear()
    monkeypatch.setattr(tracing.settings, "observability_enabled", False)
    constructor = Mock()
    monkeypatch.setattr(tracing, "Langfuse", constructor)
    with tracing.observation("sample") as span:
        assert span is None
    constructor.assert_not_called()
    tracing.tracer.cache_clear()


def test_trace_contains_usage_and_excludes_payload(monkeypatch):
    from contextlib import nullcontext

    span = Mock()
    event = Mock(return_value=nullcontext(span))
    monkeypatch.setattr(providers, "observation", event)
    model = Mock()
    model.with_structured_output.return_value.invoke.return_value = {
        "raw": SimpleNamespace(usage_metadata={"input_tokens": 10, "output_tokens": 2}),
        "parsed": Sample(category="sensitive raw content"),
        "parsing_error": None,
    }
    monkeypatch.setattr(providers, "client", lambda _: model)
    providers.generate("gemini", [("human", "private complaint")], Sample)
    span.update.assert_any_call(usage_details={"input_tokens": 10, "output_tokens": 2})
    observed = repr(event.mock_calls) + repr(span.mock_calls)
    assert "private complaint" not in observed
    assert "sensitive raw content" not in observed


def test_wrapped_provider_error():
    sdk_error = RuntimeError()
    sdk_error.code = 429
    adapter_error = ValueError()
    adapter_error.__cause__ = sdk_error
    assert providers.temporary_failure(adapter_error)
    sdk_error.code = 401
    assert not providers.temporary_failure(adapter_error)
