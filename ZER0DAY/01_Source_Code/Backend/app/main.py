from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import router
from app.core.auth import AuthUnavailable, InvalidSession
from app.core.config import settings
from app.core.logging import configure_logging
from app.jobs.scheduler import start
from app.services.identity import AccessDenied

configure_logging()


@asynccontextmanager
async def lifespan(app):
    scheduler = start()
    try:
        yield
    finally:
        scheduler.shutdown(wait=True)


app = FastAPI(title="HackFusion", version="0.3.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)


@app.exception_handler(InvalidSession)
@app.exception_handler(AccessDenied)
@app.exception_handler(AuthUnavailable)
async def auth_error(request: Request, exc: Exception):
    headers = {"Cache-Control": "no-store"}
    if isinstance(exc, InvalidSession):
        headers["WWW-Authenticate"] = "Bearer"
        status, detail = 401, "Sign in again."
    elif isinstance(exc, AccessDenied):
        status, detail = 403, "Access denied."
    else:
        status, detail = 503, "Identity service unavailable."
    return JSONResponse({"detail": detail}, status_code=status, headers=headers)
