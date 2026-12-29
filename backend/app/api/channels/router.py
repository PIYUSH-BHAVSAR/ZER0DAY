from fastapi import APIRouter

from app.api.channels.speech import router as speech_router

router = APIRouter()
router.include_router(speech_router)
