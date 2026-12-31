import pytest

from app.core.config import settings
from app.integrations.observability.tracing import tracer


@pytest.fixture(autouse=True)
def disable_external_tracing(monkeypatch):
    """Tests should not export synthetic or private fixture data to Langfuse."""
    monkeypatch.setattr(settings, "observability_enabled", False)
    tracer.cache_clear()
