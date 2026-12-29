from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

from app.api.channels.router import router as channels

router = APIRouter(prefix="/api")
router.include_router(channels)


class Health(BaseModel):
    status: Literal["ok"] = "ok"


@router.get("/health")
async def health() -> Health:
    """Process liveness only. No database or provider checks."""
    return Health()
