"""Export explicitly selected fields to Langfuse."""

from contextlib import contextmanager
from datetime import timedelta
from functools import lru_cache, wraps

from langfuse import Langfuse

from app.core.config import settings


@lru_cache(maxsize=1)
def tracer() -> Langfuse | None:
    if not settings.observability_enabled:
        return None
    public = settings.langfuse_public_key.get_secret_value()
    secret = settings.langfuse_secret_key.get_secret_value()
    if not public or not secret:
        raise ValueError(
            "Langfuse keys are required when OBSERVABILITY_ENABLED is true"
        )
    return Langfuse(
        public_key=public, secret_key=secret, base_url=settings.langfuse_base_url
    )


@contextmanager
def observation(name, *, kind="span", **fields):
    client = tracer()
    if client is None:
        yield None
        return
    error = None
    with client.start_as_current_observation(name=name, as_type=kind, **fields) as span:
        try:
            yield span
        except Exception as exc:
            # Keep exception text and stack frames out of exported observations.
            span.update(level="ERROR", status_message=type(exc).__name__)
            error = exc
    if error is not None:
        raise error


def traced_step(name, kind="span"):
    """Trace execution boundaries without exporting arguments or return values."""

    def decorate(function):
        @wraps(function)
        def wrapped(*args, **kwargs):
            with observation(name, kind=kind) as span:
                result = function(*args, **kwargs)
                if span:
                    span.update(output={"status": "completed"})
                return result

        return wrapped

    return decorate


def current_trace_id():
    client = tracer()
    return client.get_current_trace_id() if client else None


def usage_summary(now):
    """Read the last 24 hours. Return unknown on failure or truncated pagination."""
    client = tracer()
    if client is None:
        return None, None, None
    observations = []
    cursor = None
    try:
        for _ in range(5):
            result = client.api.observations.get_many(
                fields="basic,usage",
                limit=100,
                cursor=cursor,
                from_start_time=now - timedelta(hours=24),
                to_start_time=now,
                request_options={"timeout_in_seconds": 3, "max_retries": 0},
            )
            observations.extend(result.data)
            cursor = result.meta.cursor
            if not cursor:
                break
        if cursor:
            return None, None, None
    except Exception:
        return None, None, None
    calls = sum(item.name == "structured-generation" for item in observations)
    generations = [item for item in observations if item.type == "GENERATION"]
    tokens = [
        item.usage_details.get("total_tokens", item.usage_details.get("total"))
        if item.usage_details
        else None
        for item in generations
    ]
    costs = [item.total_cost for item in generations]
    return (
        calls,
        sum(tokens) if tokens and all(v is not None for v in tokens) else None,
        sum(costs) if costs and all(v is not None for v in costs) else None,
    )
