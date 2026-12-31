from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

from app.api.analytics import router as analytics
from app.api.auth import router as auth
from app.api.cases import router as cases
from app.api.channels.meta import router as meta_whatsapp
from app.api.channels.router import router as channels
from app.api.intake import router as intake
from app.api.operations import router as operations
from app.api.sla import router as sla
from app.api.work_orders import router as work_orders

router = APIRouter(prefix="/api")
router.include_router(channels)
router.include_router(meta_whatsapp)
router.include_router(auth)
router.include_router(intake)
router.include_router(cases)
router.include_router(work_orders)
router.include_router(sla)
router.include_router(analytics)
router.include_router(operations)


class Health(BaseModel):
    status: Literal["ok"] = "ok"


@router.get("/health")
async def health() -> Health:
    """Process liveness only. No database or provider checks."""
    return Health()
