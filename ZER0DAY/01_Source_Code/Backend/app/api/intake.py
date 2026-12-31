from typing import Literal
from uuid import uuid4

from fastapi import APIRouter, Depends, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from pydantic import BaseModel, Field
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.dependencies import current_user, engine, session
from app.core.auth import AuthUnavailable, InvalidSession
from app.core.exceptions import ConfigurationError
from app.integrations.storage.intake import MAX_UPLOAD_BYTES, stage
from app.schemas.auth import AuthError, Principal
from app.schemas.common import Id, Result
from app.schemas.intake import Confirmation, Message, Receipt, SessionView
from app.services.identity import AccessDenied
from app.services.intake.conversation import IntakeError, confirm, receive, resume
from app.services.intake.intent import classify, emergency_guidance, emergency_kinds
from app.services.policy.registration import answer_information


class IntakeRoute(APIRoute):
    def get_route_handler(self):
        handler = super().get_route_handler()

        async def route(request: Request):
            cid = str(uuid4())
            request.state.correlation_id = cid
            headers = {"X-Correlation-ID": cid, "Cache-Control": "no-store"}
            try:
                result = await handler(request)
                result.headers.update(headers)
                return result
            except IntakeError as error:
                status, code, message = error.status, error.code, str(error)
            except InvalidSession:
                headers["WWW-Authenticate"] = "Bearer"
                status, code, message = 401, "INVALID_SESSION", "Sign in again."
            except AccessDenied:
                status, code, message = 403, "ACCESS_DENIED", "Access denied."
            except RequestValidationError:
                status, code, message = (
                    422,
                    "INVALID_MESSAGE",
                    "Check the message payload.",
                )
            except (SQLAlchemyError, AuthUnavailable, ConfigurationError, OSError):
                status, code, message = (
                    503,
                    "INTAKE_UNAVAILABLE",
                    "Intake is temporarily unavailable.",
                )
            error = AuthError(
                code=code, message=message, correlation_id=cid, retryable=status == 503
            )
            return JSONResponse(error.model_dump(), status_code=status, headers=headers)

        return route


router = APIRouter(
    prefix="/intake",
    tags=["intake"],
    route_class=IntakeRoute,
    responses={code: {"model": AuthError} for code in (401, 403, 404, 409, 422, 503)},
)


class RouteRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4096)
    language: Literal["en", "hi", "mr"]
    emergency_only: bool = False


@router.post("/route")
def route_message(data: RouteRequest, request: Request) -> dict:
    """Public intent preview. Verified emergency contacts need no login."""
    if threats := emergency_kinds(data.text):
        return emergency_guidance(threats, data.language, request.state.correlation_id)
    if data.emergency_only:
        return {"intent": "complaint", "message": None, "contacts": []}
    intent = classify(data.text, data.language, request.state.correlation_id)
    if intent == "complaint":
        return {"intent": "complaint", "message": None, "contacts": []}
    with Session(engine()) as db:
        answer = answer_information(db, data.text, data.language)
    return {"intent": "information", "message": answer, "contacts": []}


@router.post("/messages")
def message(
    data: Message,
    request: Request,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> SessionView:
    """Save one text turn and return the owner-scoped draft."""
    return receive(db, actor, data, request.state.correlation_id)


@router.get("/sessions/{id}")
def read_session(
    id: str,
    request: Request,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> SessionView:
    """Resume the last saved turn."""
    return resume(db, actor, id, request.state.correlation_id)


class StagedAttachment(Result):
    attachment_id: Id


async def upload_content(
    request: Request, _: Principal = Depends(current_user)
) -> bytes:
    content = bytearray()
    async for chunk in request.stream():
        if len(chunk) > MAX_UPLOAD_BYTES - len(content):
            raise IntakeError(413, "FILE_TOO_LARGE", "Upload a file up to 5 MiB.")
        content.extend(chunk)
    return bytes(content)


@router.post(
    "/sessions/{id}/attachments",
    status_code=201,
    responses={413: {"model": AuthError}, 415: {"model": AuthError}},
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                mime: {"schema": {"type": "string", "format": "binary"}}
                for mime in ("image/png", "image/jpeg", "application/pdf")
            },
        }
    },
)
def upload_attachment(
    id: str,
    request: Request,
    channel: Literal["web", "ivr", "whatsapp"] = "web",
    actor: Principal = Depends(current_user),
    content: bytes = Depends(upload_content),
    db: Session = Depends(session),
) -> StagedAttachment:
    """Stage one private file for the authenticated citizen's existing draft."""
    content_type = request.headers.get("content-type", "").split(";", 1)[0].lower()
    attachment_id = stage(db, actor, id, channel, content_type, content)
    return StagedAttachment(
        attachment_id=attachment_id, correlation_id=request.state.correlation_id
    )


@router.post("/sessions/{id}/confirm")
def confirm_session(
    id: str,
    data: Confirmation,
    request: Request,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> Receipt:
    """Confirm a reviewed draft revision and register a Grievance."""
    return confirm(db, actor, id, data, request.state.correlation_id)
