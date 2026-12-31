"""Shared structured model workflow for the intake, decision and verification agents."""

from typing import NotRequired, TypedDict, TypeVar, cast
from uuid import uuid4

from langgraph.graph import END, START, StateGraph
from langsmith import tracing_context
from pydantic import BaseModel

from app.core.config import settings
from app.integrations.observability.tracing import observation

from .providers import InvalidModelOutput, ModelUnavailable, generate


class State(TypedDict):
    messages: list
    schema: type[BaseModel]
    text_only: bool
    output: NotRequired[BaseModel]
    provider: NotRequired[str]
    fallback_reason: NotRequired[str]


def primary(state: State):
    try:
        value = generate("gemini", state["messages"], state["schema"])
    except (ModelUnavailable, InvalidModelOutput) as error:
        if not state["text_only"] or not settings.groq_api_key.get_secret_value():
            raise
        return {"fallback_reason": type(error).__name__}
    return {"output": value, "provider": "gemini"}


def fallback(state: State):
    with observation("text-fallback", input={"reason": state["fallback_reason"]}):
        value = generate("groq", state["messages"], state["schema"])
    return {"output": value, "provider": "groq"}


builder = StateGraph(State)
builder.add_node("gemini", primary)
builder.add_node("groq", fallback)
builder.add_edge(START, "gemini")
builder.add_conditional_edges(
    "gemini",
    lambda state: "done" if "output" in state else "retry",
    {"done": END, "retry": "groq"},
)
builder.add_edge("groq", END)
graph = builder.compile()

T = TypeVar("T", bound=BaseModel)


def generate_structured(
    messages: list,
    schema: type[T],
    *,
    text_only: bool = False,
    correlation_id: str | None = None,
) -> T:
    """Opt into text fallback only for workloads that can be sent to both providers."""
    with (
        tracing_context(enabled=False),
        observation(
            "structured-generation",
            kind="chain",
            metadata={"correlation_id": correlation_id or str(uuid4())},
            input={"schema": schema.__name__, "text_only": text_only},
        ) as span,
    ):
        result = graph.invoke(
            {"messages": messages, "schema": schema, "text_only": text_only}
        )
        if span:
            span.update(output={"provider": result["provider"], "status": "validated"})
        return cast(T, result["output"])
