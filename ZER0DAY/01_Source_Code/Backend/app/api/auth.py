from uuid import uuid4

from fastapi import APIRouter, Depends, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.dependencies import authenticated, current_user, session
from app.core.auth import AuthUnavailable, Identity, InvalidSession
from app.core.exceptions import ConfigurationError
from app.models.identity import ContactPreference
from app.schemas.auth import AuthError, ContactInput, ContactStatus, Principal
from app.services.identity import AccessDenied, save_contact


class AuthRoute(APIRoute):
    def get_route_handler(self):
        handle = super().get_route_handler()

        async def protected(request):
            cid = str(uuid4())
            headers = {"X-Correlation-ID": cid, "Cache-Control": "no-store"}
            try:
                result = await handle(request)
                result.headers.update(headers)
                return result
            except InvalidSession:
                headers["WWW-Authenticate"] = "Bearer"
                status, code, message = 401, "INVALID_SESSION", "Sign in again."
            except AccessDenied:
                status, code, message = 403, "ACCESS_DENIED", "Access denied."
            except RequestValidationError:
                status, code, message = (
                    422,
                    "INVALID_CONTACT",
                    "Provide consent and a valid email or international phone number.",
                )
            except (AuthUnavailable, ConfigurationError, SQLAlchemyError):
                status, code, message = (
                    503,
                    "AUTH_UNAVAILABLE",
                    "Identity service unavailable.",
                )
            error = AuthError(
                code=code, message=message, correlation_id=cid, retryable=status == 503
            )
            return JSONResponse(error.model_dump(), status_code=status, headers=headers)

        return protected


router = APIRouter(
    prefix="/auth",
    tags=["identity"],
    route_class=AuthRoute,
    responses={s: {"model": AuthError} for s in (401, 403, 422, 503)},
)


@router.get("/me")
def me(actor: Principal = Depends(current_user)) -> Principal:
    """Get the internal user and current scoped grants. All users have citizen access."""
    return actor


@router.get("/contact")
def contact(
    actor: Principal = Depends(current_user), db: Session = Depends(session)
) -> ContactStatus | None:
    pref = db.get(ContactPreference, actor.user_id)
    if pref:
        return ContactStatus(
            channel=pref.channel, verified=pref.verified_at is not None
        )
    return None


@router.put("/contact")
def update_contact(
    data: ContactInput,
    actor: Principal = Depends(current_user),
    identity: Identity = Depends(authenticated),
    db: Session = Depends(session),
) -> ContactStatus:
    """Record consent. Unverified destinations are ineligible for delivery."""
    result = save_contact(db, actor.user_id, identity, data)
    db.commit()
    return result


@router.delete("/contact", status_code=204)
def withdraw(
    actor: Principal = Depends(current_user), db: Session = Depends(session)
) -> Response:
    pref = db.get(ContactPreference, actor.user_id)
    if pref:
        db.delete(pref)
        db.commit()
    return Response(status_code=204)
