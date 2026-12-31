"""Publish a standalone synthetic trace only when explicitly requested."""

import argparse
import time

from app.integrations.observability.tracing import tracer


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--publish", action="store_true", help="Make this synthetic trace public"
    )
    parser.add_argument(
        "--verify-latest", action="store_true", help="Verify an existing demo trace"
    )
    args = parser.parse_args()
    if args.publish == args.verify_latest:
        parser.error("Choose --publish or --verify-latest")
    client = tracer()
    if client is None:
        parser.error("Set OBSERVABILITY_ENABLED=true and configure Langfuse first")
    trace_id = None
    if args.publish:
        with client.start_as_current_observation(
            name="synthetic-demo", as_type="chain"
        ):
            trace_id = client.get_current_trace_id()
            with client.start_as_current_observation(
                name="policy-gate-demo",
                as_type="guardrail",
                input={"synthetic": True, "category": "DEMO"},
                output={"result": "HUMAN_REVIEW", "reason": "DEMO_RULE"},
            ):
                pass
            client.set_current_trace_as_public()
        client.flush()
    for _ in range(10):
        try:
            result = client.api.observations.get_many(
                name="synthetic-demo",
                trace_id=trace_id,
                fields="basic",
                limit=20,
                request_options={"timeout_in_seconds": 5, "max_retries": 0},
            )
            for item in result.data:
                if item.public and item.trace_id:
                    url = client.get_trace_url(trace_id=item.trace_id)
                    if url:
                        print(url)
                        return
        except Exception:
            pass
        time.sleep(2)
    raise RuntimeError(
        "Public trace could not be verified. Check Langfuse before retrying."
    )


if __name__ == "__main__":
    main()
