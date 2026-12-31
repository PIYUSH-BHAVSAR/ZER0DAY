import json

from app.integrations.ai.workflow import generate_structured

from .prompts import SYSTEM
from .schemas import VoiceExtraction


def extract(state: dict, message: str, categories: list[tuple[str, str, str]], correlation_id: str) -> VoiceExtraction:
    context = {
        "draft": state.get("draft", {}),
        "spoken_location": state.get("spoken_location"),
        "previous_question": state.get("previous_question"),
        "categories": categories,
        "utterance": message,
    }
    return generate_structured(
        [("system", SYSTEM), ("human", json.dumps(context, ensure_ascii=False))],
        VoiceExtraction,
        text_only=True,
        correlation_id=correlation_id,
    )
