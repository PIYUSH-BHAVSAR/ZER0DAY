"""Compact, voice-first turn processing. No web intake mutation."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.ivr_v2.agent import extract
from app.core.config import settings
from app.models.policy import CategoryPolicy, PolicyVersion
from app.schemas.intake import Draft
from app.services.intake.conversation import IntakeError
from app.services.intake.geocoding import resolve_place
from app.services.intake.intent import emergency_guidance, emergency_kinds
from app.services.policy import registration
from app.services.policy.decision import required_missing

QUESTIONS = {
    "en": {"description": "What problem are you reporting?", "locality": "What is the name of your area or ward?", "taluka": "Which taluka is it in?", "urgency": "How urgent is the problem?", "category_id_suggestion": "Please tell me more about the problem.", "location": "I could not verify that location. Please name the area or ward and taluka."},
    "hi": {"description": "आप किस समस्या की शिकायत करना चाहते हैं?", "locality": "अपने इलाके या वार्ड का नाम बताएं।", "taluka": "यह किस तालुका में है?", "urgency": "समस्या कितनी जरूरी है?", "category_id_suggestion": "समस्या के बारे में थोड़ा और बताएं।", "location": "स्थान की पुष्टि नहीं हुई। कृपया इलाका या वार्ड और तालुका बताएं।"},
    "mr": {"description": "तुम्हाला कोणती समस्या नोंदवायची आहे?", "locality": "तुमच्या परिसराचे किंवा वॉर्डचे नाव सांगा.", "taluka": "तो कोणत्या तालुक्यात आहे?", "urgency": "ही समस्या किती तातडीची आहे?", "category_id_suggestion": "समस्येबद्दल थोडी अधिक माहिती सांगा.", "location": "ठिकाण पडताळता आले नाही. कृपया परिसर किंवा वॉर्ड आणि तालुका सांगा."},
}


def empty_state(language: str) -> dict:
    return {
        "language": language,
        "spoken_location": None,
        "location_verified": False,
        "previous_question": None,
        "draft": Draft(
            original_text=None, description=None, category_id_suggestion=None,
            locality=None, taluka=None, duration=None, urgency=None,
            severity=None, affected_population=None, attachments=[], custom_fields={},
        ).model_dump(mode="json"),
    }


def turn(db: Session, state: dict, message: str, language: str, correlation_id: str):
    policy = db.scalar(select(PolicyVersion).where(PolicyVersion.active.is_(True)))
    if policy is None:
        raise IntakeError(503, "POLICY_UNAVAILABLE", "Intake policy is unavailable.")
    categories = db.execute(select(CategoryPolicy.category_id, CategoryPolicy.category, CategoryPolicy.subcategory).where(CategoryPolicy.version_id == policy.id)).all()
    db.commit()
    if threat := emergency_kinds(message):
        response = emergency_guidance(threat, language)["message"]
        return state, response, False, policy.sequence
    try:
        result = extract(state, message, [tuple(row) for row in categories], correlation_id)
    except RuntimeError:
        raise IntakeError(503, "INTAKE_UNAVAILABLE", "Voice intake is temporarily unavailable.") from None
    if result.intent == "information":
        response = registration.answer_information(db, message, language)
        return state, response, False, policy.sequence
    draft = dict(state["draft"])
    if draft["original_text"] is None and result.description:
        draft["original_text"] = message
    known = {row[0] for row in categories}
    for key in ("description", "category_id_suggestion", "duration", "urgency", "severity", "affected_population"):
        value = getattr(result, key)
        if value and (key != "category_id_suggestion" or value in known):
            draft[key] = value
    spoken = result.spoken_location or result.locality
    if spoken:
        state["spoken_location"] = spoken
    if result.locality or result.taluka or spoken:
        proposed = ", ".join(filter(None, (result.locality or spoken, result.taluka or draft["taluka"])))
        # Read configured jurisdiction names, never assume a caller's taluka is verified.
        from app.models.policy import Department
        mappings = db.scalars(select(Department.jurisdiction_mapping).distinct()).all()
        talukas = {name.strip() for mapping in mappings for name in mapping.partition(":")[-1].split(";") if name.strip()}
        db.commit()
        verified = resolve_place(proposed, talukas) if settings.google_maps_api_key.get_secret_value() else {}
        if verified:
            draft.update(verified)
            state["location_verified"] = True
        else:
            state["location_verified"] = False
            # Keep stated locality separately; old verified fields cannot authorize
            # a corrected, unverified location.
            draft["locality"] = None
            draft["taluka"] = None
    validated = Draft.model_validate(draft)
    state["draft"] = validated.model_dump(mode="json")
    state["language"] = language
    needed = [field for field in ("description", "locality", "taluka", "urgency", "category_id_suggestion") if not getattr(validated, field)]
    if validated.category_id_suggestion:
        with db.begin():
            category = db.scalar(select(CategoryPolicy).where(CategoryPolicy.version_id == policy.id, CategoryPolicy.category_id == validated.category_id_suggestion))
            if category and required_missing(category, validated):
                needed.extend(field for field in category.required_fields if field not in needed)
    if state["spoken_location"] and not state["location_verified"]:
        question = QUESTIONS[language]["location"]
    else:
        question = QUESTIONS[language].get(needed[0], f"Please provide {needed[0]}.") if needed else ""
    state["previous_question"] = question
    return state, question, not needed and state["location_verified"], policy.sequence
