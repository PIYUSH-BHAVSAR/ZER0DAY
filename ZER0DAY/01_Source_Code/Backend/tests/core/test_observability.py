from datetime import datetime, timezone
from types import SimpleNamespace

import pytest

from app.integrations.observability import tracing


def test_usage_summary_complete_and_unavailable(monkeypatch):
    observations = [
        SimpleNamespace(
            name="structured-generation",
            type="CHAIN",
            usage_details=None,
            total_cost=None,
        ),
        SimpleNamespace(
            name="gemini",
            type="GENERATION",
            usage_details={"total_tokens": 12},
            total_cost=0.002,
        ),
    ]
    api = SimpleNamespace(
        observations=SimpleNamespace(
            get_many=lambda **kw: SimpleNamespace(
                data=observations, meta=SimpleNamespace(cursor=None)
            )
        )
    )
    monkeypatch.setattr(tracing, "tracer", lambda: SimpleNamespace(api=api))
    assert tracing.usage_summary(datetime.now(timezone.utc)) == (1, 12, 0.002)
    api.observations.get_many = lambda **kw: SimpleNamespace(
        data=observations, meta=SimpleNamespace(cursor="more")
    )
    assert tracing.usage_summary(datetime.now(timezone.utc)) == (None, None, None)


def test_observation_does_not_export_exception_text(monkeypatch):
    updates = []

    class Context:
        def __enter__(self):
            return SimpleNamespace(update=lambda **kw: updates.append(kw))

        def __exit__(self, kind, value, traceback):
            assert kind is None

    client = SimpleNamespace(start_as_current_observation=lambda **kw: Context())
    monkeypatch.setattr(tracing, "tracer", lambda: client)
    with pytest.raises(ValueError, match="private"):
        with tracing.observation("test"):
            raise ValueError("private")
    assert updates == [{"level": "ERROR", "status_message": "ValueError"}]
