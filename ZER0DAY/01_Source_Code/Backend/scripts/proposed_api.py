"""Build the review document offline. No FastAPI routers are registered here."""

import json
import re
from http import HTTPStatus
from pathlib import Path

from pydantic.json_schema import models_json_schema

from app.schemas import admin as a
from app.schemas import grievance as g
from app.schemas import intake as i
from app.schemas import notifications as n
from app.schemas import public as p
from app.schemas import work_order as w
from app.schemas.auth import AuthError
from app.schemas.common import Page

OUTPUT = Path(__file__).resolve().parents[2] / "contracts/openapi.proposed.json"
# method/path, authorization boundary, request, response, success status
ROUTES = [
    ("GET /api/categories", "authenticated", None, Page[g.Category], 200),
    ("GET /api/departments", "authenticated", None, Page[g.Department], 200),
    ("GET /api/grievances", "owner or scoped staff", None, Page[g.CaseSummary], 200),
    ("GET /api/grievances/history", "scoped staff", None, Page[g.Precedent], 200),
    ("GET /api/grievances/{id}", "owner or scoped staff", None, g.CaseView, 200),
    ("GET /api/incidents/{id}", "scoped staff", None, g.Incident, 200),
    ("GET /api/department/work-orders", "scoped staff", None, Page[w.WorkOrder], 200),
    (
        "PATCH /api/work-orders/{id}/status",
        "assigned staff",
        w.Progress,
        w.WorkResult,
        200,
    ),
    (
        "POST /api/work-orders/{id}/transfer",
        "authorized staff",
        w.Transfer,
        w.WorkResult,
        200,
    ),
    (
        "POST /api/grievances/{id}/evidence",
        "owner or authorized officer",
        g.Evidence,
        g.EvidenceResult,
        201,
    ),
    (
        "POST /api/feedback/{token}",
        "owner with feedback token",
        g.Feedback,
        g.FeedbackResult,
        200,
    ),
    (
        "POST /api/admin/reviews/{id}/actions",
        "scoped reviewer",
        a.ReviewCommand,
        a.ReviewResult,
        200,
    ),
    ("POST /api/mock-webhook", "internal only", n.MockAction, n.MockResult, 200),
]
PORTS = [
    # Keep offline bulk-policy and scoped-review fixtures distinct from live portal commands.
    a.PolicyUpload,
    a.PolicyPreview,
    a.ApplyPolicy,
    a.PolicyResult,
    Page[a.ReviewItem],
    i.ChannelMessage,
    i.Confirmation,
    i.Receipt,
    n.DeliveryEvent,
    n.DeliveryOutcome,
    a.Advance,
    a.ClockResult,
    a.Analytics,
    Page[a.Hotspot],
    Page[a.AuditEntry],
    a.TechnicalHealth,
    Page[p.PublicIssue],
    p.PublicStats,
]


def build():
    types = [AuthError, *PORTS]
    for _, _, body, response, _ in ROUTES:
        if body:
            types.append(body)
        types.append(response)
    refs, definitions = models_json_schema(
        [(model, "validation") for model in dict.fromkeys(types)],
        ref_template="#/components/schemas/{model}",
    )

    fixture_paths = {}
    for path in sorted((OUTPUT.parent / "fixtures").glob("*/*.json")):
        fixture_paths.setdefault(path.name.split(".")[0], []).append(
            path.relative_to(OUTPUT.parent).as_posix()
        )

    for name, schema in definitions["$defs"].items():
        if name in fixture_paths:
            schema["x-fixtures"] = fixture_paths[name]

    def content(model):
        return {"application/json": {"schema": refs[model, "validation"]}}

    paths = {}
    for route, scope, body, response, status in ROUTES:
        method, path = route.split()
        params = [
            {
                "name": key,
                "in": "path",
                "required": True,
                "schema": {"type": "string", "minLength": 1},
            }
            for key in re.findall(r"{(\w+)}", path)
        ]
        if issubclass(response, Page):
            for key, default in (("page", 1), ("page_size", 20)):
                params.append(
                    {
                        "name": key,
                        "in": "query",
                        "schema": {
                            "type": "integer",
                            "default": default,
                            "minimum": 1,
                            **({"maximum": 100} if key == "page_size" else {}),
                        },
                    }
                )
        security = (
            []
            if scope == "public"
            else [{"Internal" if scope == "internal only" else "Bearer": []}]
        )
        errors = [400, 422, 429, 503]
        if security:
            errors.extend([401, 403, 404])
        if body:
            errors.append(409)
        responses = {
            str(code): {
                "description": HTTPStatus(code).phrase,
                "content": content(AuthError if code != status else response),
                "headers": {"X-Correlation-ID": {"schema": {"type": "string"}}},
            }
            for code in [status, *errors]
        }
        op = {
            "operationId": re.sub(r"[^a-zA-Z0-9]+", "_", route).strip("_"),
            "summary": "Proposed only Ã‚Â· " + scope,
            "x-access": scope,
            "x-implemented": False,
            "security": security,
            "parameters": params,
            "responses": responses,
        }
        if body:
            op["requestBody"] = {"required": True, "content": content(body)}
        paths.setdefault(path, {})[method.lower()] = op
    return {
        "openapi": "3.1.0",
        "info": {
            "title": "HackFusion proposals (offline review only)",
            "version": "0.3.0-draft",
        },
        "servers": [{"url": "https://contracts.invalid"}],
        "paths": paths,
        "components": {
            "schemas": definitions["$defs"],
            "securitySchemes": {
                "Bearer": {"type": "http", "scheme": "bearer", "bearerFormat": "JWT"},
                "Internal": {
                    "type": "http",
                    "scheme": "bearer",
                    "description": "Proposed service credential only. Never issue to browsers.",
                },
            },
        },
    }


if __name__ == "__main__":
    OUTPUT.write_text(
        json.dumps(build(), indent=2, ensure_ascii=False) + "\n", encoding="utf8"
    )
