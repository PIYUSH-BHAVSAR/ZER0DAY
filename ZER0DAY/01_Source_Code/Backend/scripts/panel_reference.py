"""Render the implemented HTTP contract for panel developers."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def describe(schema):
    if "$ref" in schema:
        return schema["$ref"].rsplit("/", 1)[-1]
    if "anyOf" in schema:
        return " / ".join(describe(s) for s in schema["anyOf"])
    if schema.get("type") == "array":
        return f"array of {describe(schema.get('items', {}))}"
    return schema.get("format") or schema.get("type", "object")


def render(spec):
    lines = [
        "# Implemented panel API reference",
        "",
        "Generated from [OpenAPI](../contracts/openapi.json). Schema names refer to its components.",
        "Regenerate from backend with `python -m scripts.panel_reference`.",
        "",
        "| Method | Path | Input | Success output |",
        "|---|---|---|---|",
    ]
    for path, methods in spec["paths"].items():
        for method, operation in methods.items():
            if method not in {"get", "post", "put", "patch", "delete"}:
                continue
            inputs = [
                f"{p['name']} ({p['in']}, {describe(p.get('schema', {}))})"
                for p in operation.get("parameters", [])
            ]
            body = operation.get("requestBody", {}).get("content", {})
            inputs.extend(
                f"{media}: {describe(value.get('schema', {}))}"
                for media, value in body.items()
            )
            responses = []
            for status, response in operation.get("responses", {}).items():
                if status.startswith("2"):
                    content = response.get("content", {})
                    responses.append(
                        f"{status} "
                        + ", ".join(
                            describe(v.get("schema", {})) for v in content.values()
                        )
                    )
            lines.append(
                f"| {method.upper()} | `{path}` | {'; '.join(inputs) or 'None'} | "
                f"{'; '.join(responses)} |"
            )
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    spec = json.loads((ROOT / "contracts/openapi.json").read_text(encoding="utf8"))
    (ROOT / "docs/panel-api-reference.md").write_text(render(spec), encoding="utf8")
