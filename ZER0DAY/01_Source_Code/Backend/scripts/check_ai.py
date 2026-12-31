"""Run isolated AI checks using synthetic text and explicit live-provider options."""

import argparse

from langchain_core.tools import tool
from langsmith import tracing_context
from pydantic import BaseModel, ConfigDict

from app.integrations.ai.embeddings import embed
from app.integrations.ai.providers import generate
from app.integrations.ai.workflow import generate_structured
from app.integrations.observability.tracing import observation, tracer


class Probe(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category: str


@tool
def retrieve_demo_matches() -> dict[str, list[str]]:
    """Find the closest of three synthetic service reports in each query language."""
    categories = ["water", "roads", "lighting"]
    passages = embed(
        [
            "Water has stopped flowing from taps in this area.",
            "There is a large pothole damaging vehicles.",
            "Street lights do not work at night.",
        ],
        role="passage",
    )
    queries = embed(
        [
            "No water from our taps",
            "नलों में पानी नहीं आ रहा है",
            "नळाला पाणी येत नाही",
            "Society mein tap का पानी बंद है",
        ],
        role="query",
    )
    rankings = {}
    for language, query in zip(("en", "hi", "mr", "mixed"), queries):
        scores = [sum(x * y for x, y in zip(query, passage)) for passage in passages]
        rankings[language] = [
            categories[i]
            for i in sorted(range(len(scores)), key=scores.__getitem__, reverse=True)[
                :2
            ]
        ]
    return rankings


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--provider",
        choices=["gemini", "groq", "workflow"],
        help="Also make a live model request using synthetic text.",
    )
    args = parser.parse_args()
    telemetry = tracer()
    try:
        with (
            tracing_context(enabled=False),
            observation("milestone-5-smoke", kind="chain"),
        ):
            with observation(retrieve_demo_matches.name, kind="tool") as span:
                matches = retrieve_demo_matches.invoke({})
                if span:
                    span.update(output=matches)
            print("Retrieval:", matches)
            if any("water" not in ranking for ranking in matches.values()):
                raise RuntimeError("Unexpected multilingual retrieval result")
            if args.provider:
                messages = [
                    (
                        "human",
                        "Synthetic report: no water from the taps. Return category 'water'.",
                    )
                ]
                result = (
                    generate_structured(messages, Probe, text_only=True)
                    if args.provider == "workflow"
                    else generate(args.provider, messages, Probe)
                )
                if result.category != "water":
                    raise RuntimeError("Unexpected synthetic category")
                print("Structured provider check passed")
            with observation(
                "validate-demo-result", kind="guardrail", output={"passed": True}
            ):
                pass
    finally:
        if telemetry:
            telemetry.flush()


if __name__ == "__main__":
    main()
