"""Persist guest web drafts and deduplicate accepted messages per citizen."""

import hashlib
import json
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.agents.intake.agent import (
    Change,
    Extraction,
    extract,
    interpret_location_reply,
)
from app.core.config import settings
from app.integrations.ai.embeddings import VERSION
from app.integrations.observability.tracing import traced_step
from app.models.conversation import ConversationSession, Message
from app.models.evidence import Evidence
from app.models.grievance import Grievance
from app.models.identity import User
from app.models.policy import CategoryPolicy, Department, PolicyVersion
from app.schemas.auth import Principal
from app.schemas.intake import ChannelMessage, Confirmation, Draft, Receipt, SessionView
from app.schemas.intake import Message as MessageInput
from app.services.identity import AccessDenied, issue_tracking
from app.services.incidents.grouping import GroupingRules, attach
from app.services.notifications.outbox import publish
from app.services.policy import registration
from app.services.work_orders.coordination import create_plan

from .geocoding import resolve_location, resolve_place
from .intent import classify, emergency_guidance, emergency_kinds
from .questions import QUESTIONS


class IntakeError(Exception):
    def __init__(self, status: int, code: str, message: str):
        super().__init__(message)
        self.status = status
        self.code = code


def stale():
    return IntakeError(409, "STALE_DRAFT", "Refresh the draft and retry the message.")


def owned(db: Session, actor: Principal, session_id: str, *, lock=False, channel="web"):
    try:
        identifier = UUID(session_id)
    except ValueError:
        raise IntakeError(404, "SESSION_NOT_FOUND", "Draft not found.") from None
    stmt = select(ConversationSession).where(
        ConversationSession.id == identifier,
        ConversationSession.citizen_id == actor.user_id,
        ConversationSession.channel == channel,
    )
    row = db.scalar(stmt.with_for_update() if lock else stmt)
    if not row:
        raise IntakeError(404, "SESSION_NOT_FOUND", "Draft not found.")
    return row


def view(row: ConversationSession, correlation_id: str) -> SessionView:
    return SessionView(
        session_id=str(row.id),
        schema_version=row.schema_version,
        revision=row.revision,
        correlation_id=correlation_id,
        **{
            key: value
            for key, value in row.draft.items()
            if key not in {"device_location", "information_query", "location_confirmed"}
        },
    )


def resume(
    db: Session,
    actor: Principal,
    session_id: str,
    correlation_id: str,
    *,
    channel="web",
) -> SessionView:
    return view(owned(db, actor, session_id, channel=channel), correlation_id)


def message_content(message: MessageInput | ChannelMessage, audio_digest=None):
    """Persist replay data without duplicating precise device coordinates."""
    if not message.location and not audio_digest:
        return message.model_dump_json(exclude={"location"})
    record = message.model_dump(mode="json", exclude={"location"})
    if message.location:
        record["location_hash"] = hashlib.sha256(
            message.location.model_dump_json().encode()
        ).hexdigest()
    if audio_digest:
        record["audio_digest"] = audio_digest
    return json.dumps(record)


def replay(
    db: Session,
    actor: Principal,
    message: MessageInput | ChannelMessage,
    correlation_id: str,
    *,
    audio_digest: str | None = None,
):
    match = db.scalar(
        select(Message).where(
            Message.provider == message.channel,
            Message.sender_ref == str(actor.user_id),
            Message.message_id == message.message_id,
        )
    )
    if match is None:
        return None
    if audio_digest:
        stored = json.loads(match.content)
        stored.pop("text", None)
        expected = json.loads(message_content(message, audio_digest))
        expected.pop("text", None)
        identical = stored == expected
    else:
        identical = json.loads(match.content) == json.loads(message_content(message))
    if not identical:
        raise IntakeError(
            409,
            "IDEMPOTENCY_CONFLICT",
            "This message ID was already used with different content.",
        )
    return resume(
        db, actor, str(match.session_id), correlation_id, channel=message.channel
    )


def staged_evidence(db: Session, actor: Principal, row, identifiers: list[str]):
    try:
        ids = {UUID(value) for value in identifiers}
    except ValueError:
        ids = set()
    matches = (
        db.scalars(
            select(Evidence).where(
                Evidence.id.in_(ids),
                Evidence.session_id == row.id,
                Evidence.uploader_id == actor.user_id,
                Evidence.stage == "INTAKE",
            )
        ).all()
        if row is not None and ids
        else []
    )
    if {str(item.id) for item in matches} != set(identifiers):
        raise IntakeError(
            422, "INVALID_ATTACHMENT", "Upload the file to this draft first."
        )
    return matches


def active_policy(db: Session, *, lock=False):
    stmt = select(PolicyVersion).where(PolicyVersion.active.is_(True))
    row = db.scalar(stmt.with_for_update(read=True) if lock else stmt)
    if not row:
        raise IntakeError(
            503, "POLICY_UNAVAILABLE", "Intake requirements are unavailable."
        )
    return row


@traced_step("intake-turn", "chain")
def receive(
    db: Session,
    actor: Principal,
    message: MessageInput | ChannelMessage,
    correlation_id: str,
    *,
    simulated=False,
    audio_digest: str | None = None,
) -> SessionView:
    with db.begin():
        if previous := replay(
            db, actor, message, correlation_id, audio_digest=audio_digest
        ):
            return previous
        policy = active_policy(db)
        policy_id, version = policy.id, policy.sequence
        required_by_category = dict(
            db.execute(
                select(
                    CategoryPolicy.category_id, CategoryPolicy.required_fields
                ).where(CategoryPolicy.version_id == policy_id)
            ).all()
        )
        categories = [
            (category_id, category, subcategory)
            for category_id, category, subcategory in db.execute(
                select(
                    CategoryPolicy.category_id,
                    CategoryPolicy.category,
                    CategoryPolicy.subcategory,
                )
                .where(CategoryPolicy.version_id == policy_id)
                .order_by(CategoryPolicy.category_id)
            )
        ]
        baseline = None
        device_location = None
        previous_query = None
        row = None
        if message.session_id:
            row = owned(db, actor, message.session_id, channel=message.channel)
            if row.confirmed_at:
                raise stale()
            baseline = view(row, correlation_id)
            device_location = row.draft.get("device_location")
            previous_query = row.draft.get("information_query")
            location_confirmed = row.draft.get("location_confirmed", False)
        else:
            location_confirmed = False
        staged_evidence(db, actor, row, message.attachments)

    if message.text and settings.mock_integrations and not simulated:
        raise IntakeError(
            503, "INTAKE_UNAVAILABLE", "Live intake requires MOCK_INTEGRATIONS=false."
        )
    draft = (
        baseline.draft
        if baseline
        else Draft(
            original_text=message.text,
            description=None,
            category_id_suggestion=None,
            locality=None,
            taluka=None,
            duration=None,
            urgency=None,
            severity=None,
            affected_population=None,
            attachments=[],
            custom_fields={},
        )
    )
    information_reply = None
    query = None
    route = "extract"
    if message.text and not message.attachments and not simulated and not (
        baseline and baseline.missing_fields[:1] == ["location_confirmation"]
    ):
        threat = emergency_kinds(message.text)
        route = "emergency" if threat else classify(
            message.text, message.language, correlation_id
        )
        if threat:
            guidance = emergency_guidance(threat, message.language, correlation_id)
            information_reply = guidance["message"]
            information_reply += " " + " ".join(
                f"{item['label']}: {item['number']} ({item['source']})"
                for item in guidance["contacts"]
            )
        elif route == "information":
            query = message.text
            if previous_query and len(message.text.split()) <= 7:
                query = f"{previous_query[:350]} — {message.text}"
            information_reply = registration.answer_information(
                db, query, message.language
            )
    try:
        proposal = None
        rejected_location = False
        if information_reply is not None:
            pass
        elif message.text and settings.mock_integrations:
            # Offline scripts send one answer at a time and a valid category ID.
            if message.text in {category[0] for category in categories}:
                proposal = Extraction(
                    changes=[Change(field="category_id_suggestion", value=message.text)]
                )
            else:
                for field in (
                    "description",
                    "locality",
                    "taluka",
                    "urgency",
                    *(
                        k
                        for k in required_by_category.get(
                            draft.category_id_suggestion, []
                        )
                        if k in {"duration", "severity", "affected_population"}
                    ),
                ):
                    if not getattr(draft, field):
                        proposal = Extraction(
                            changes=[Change(field=field, value=message.text)]
                        )
                        break
        elif message.text and baseline and baseline.missing_fields[:1] == ["location_confirmation"]:
            intent = interpret_location_reply(
                message.text, draft.locality, draft.taluka, correlation_id
            )
            if intent == "confirm":
                location_confirmed = True
            elif intent == "change":
                location_confirmed = False
                rejected_location = True
                draft.locality = None
                draft.taluka = None
                proposal = extract(
                    draft,
                    baseline.assistant_message,
                    message.text,
                    categories,
                    correlation_id,
                )
        elif message.text:
            proposal = extract(
                draft,
                previous_query or (baseline.assistant_message if baseline else None),
                message.text,
                categories,
                correlation_id,
            )
            if (
                proposal.information_query
                and not proposal.changes
                and not message.attachments
            ):
                query = proposal.information_query
                information_reply = registration.answer_information(
                    db, query, message.language
                )
    except RuntimeError:
        raise IntakeError(
            503,
            "INTAKE_UNAVAILABLE",
            "The intake model is unavailable. Retry this message.",
        ) from None
    values = draft.model_dump()
    if not baseline and information_reply is not None:
        values["original_text"] = None
    elif not values["original_text"] and message.text and information_reply is None:
        values["original_text"] = message.text
    values["attachments"] = list(dict.fromkeys(draft.attachments + message.attachments))
    if len(values["attachments"]) > 5:
        raise IntakeError(
            422, "TOO_MANY_ATTACHMENTS", "A draft can include up to five files."
        )
    known = {row[0] for row in categories}
    if values["category_id_suggestion"] not in known:
        values["category_id_suggestion"] = None
    for change in proposal.changes if proposal else ():
        value = change.value.strip() if change.value else None
        value = value or None
        if (
            change.field == "category_id_suggestion"
            and value is not None
            and value not in known
        ):
            continue
        values[change.field] = value
        if change.field in {"locality", "taluka"}:
            location_confirmed = False

    gps_resolved = False
    if (
        message.location
        and information_reply is None
        and not settings.mock_integrations
        and 0 < message.location.accuracy_m <= 100
        and not location_confirmed
        and (
            not values["locality"]
            or (baseline and baseline.missing_fields[:1] == ["location_confirmation"])
        )
        and not rejected_location
    ):
        with db.begin():
            mappings = db.scalars(
                select(Department.jurisdiction_mapping).distinct()
            ).all()
        talukas = {
            name.strip()
            for mapping in mappings
            for name in mapping.partition(":")[-1].split(";")
            if name.strip()
        }
        resolved = resolve_location(message.location, talukas)
        if resolved:
            values.update(resolved)
            gps_resolved = True
            location_confirmed = False

    if (
        information_reply is None
        and not settings.mock_integrations
        and not location_confirmed
        and not gps_resolved
        and values["locality"]
        and settings.google_maps_api_key.get_secret_value()
    ):
        with db.begin():
            mappings = db.scalars(select(Department.jurisdiction_mapping).distinct()).all()
        talukas = {
            name.strip()
            for mapping in mappings
            for name in mapping.partition(":")[-1].split(";")
            if name.strip()
        }
        resolved = resolve_place(values["locality"], talukas)
        if resolved:
            values.update(resolved)
        # A lookup outage must not erase a place the citizen explicitly gave.
        # Keep it unconfirmed and ask only for fields the message did not supply.

    missing = [
        name
        for name in ("description", "locality", "taluka", "urgency")
        if not values[name]
    ]
    if not missing and not values["category_id_suggestion"]:
        missing.append("category_id_suggestion")
    if not missing:
        missing.extend(
            field
            for field in required_by_category.get(values["category_id_suggestion"], [])
            if field in {"duration", "severity", "affected_population", "attachments"}
            and not values.get(field)
        )
    if (
        not location_confirmed
        and values["locality"]
        and values["taluka"]
        and not settings.mock_integrations
        and (settings.google_maps_api_key.get_secret_value() or message.location or device_location)
    ):
        missing.insert(0, "location_confirmation")
    if information_reply is not None:
        missing = []
    updated = Draft.model_validate(values)
    questions = QUESTIONS[message.language]
    new_state = dict(
        draft=updated.model_dump(mode="json"),
        missing_fields=missing,
        ready_to_confirm=not missing and information_reply is None,
        assistant_message=information_reply
        or (
            questions["location_confirmation"].format(locality=values["locality"], taluka=values["taluka"])
            if missing and missing[0] == "location_confirmation"
            else questions[missing[0] if missing else "review"]
        ),
    )
    new_state["location_confirmed"] = location_confirmed
    if information_reply is not None:
        new_state["information_query"] = query
    if information_reply is None:
        if message.location:
            device_location = message.location.model_dump(
                mode="json", exclude={"device_timestamp"}
            )
        if device_location:
            new_state["device_location"] = device_location
    elif device_location:
        new_state["device_location"] = device_location
    with db.begin():
        # Serialize accepted writes for this citizen after inference finishes.
        user = db.scalar(select(User).where(User.id == actor.user_id).with_for_update())
        if not user or not user.active:
            raise AccessDenied
        if previous := replay(
            db, actor, message, correlation_id, audio_digest=audio_digest
        ):
            return previous
        if active_policy(db, lock=True).id != policy_id:
            raise stale()
        if baseline:
            row = owned(
                db, actor, baseline.session_id, lock=True, channel=message.channel
            )
            if row.revision != baseline.revision or row.confirmed_at:
                raise stale()
            row.revision += 1
            row.draft = new_state
            row.schema_version = version
            row.language = message.language
            row.updated_at = func.now()
        else:
            row = ConversationSession(
                citizen_id=actor.user_id,
                language=message.language,
                channel=message.channel,
                draft=new_state,
                schema_version=version,
                revision=1,
            )
            db.add(row)
        db.flush()
        db.add(
            Message(
                session_id=row.id,
                provider=message.channel,
                sender_ref=str(actor.user_id),
                message_id=message.message_id,
                content=message_content(message, audio_digest),
            )
        )
        return view(row, correlation_id)


def _validate_confirmation(
    db: Session,
    actor: Principal,
    session_id: str,
    body: Confirmation,
    correlation_id: str,
    channel: str,
    *,
    lock: bool,
) -> Receipt | tuple[ConversationSession, PolicyVersion, Draft, CategoryPolicy]:
    user_query = select(User).where(User.id == actor.user_id)
    user = db.scalar(user_query.with_for_update() if lock else user_query)
    if not user or not user.active:
        raise AccessDenied
    row = owned(db, actor, session_id, lock=lock, channel=channel)
    # Idempotency: return existing receipt if already registered.
    existing = db.scalar(
        select(Grievance).where(
            Grievance.citizen_id == actor.user_id,
            Grievance.client_submission_id == body.client_submission_id,
        )
    )
    if existing:
        if (
            existing.session_id != row.id
            or row.revision != body.revision
            or row.schema_version != body.schema_version
        ):
            raise IntakeError(
                409, "IDEMPOTENCY_CONFLICT", "Use the original submission."
            )
        return Receipt(
            grievance_id=str(existing.id),
            reference=existing.reference,
            submitted_at=existing.submitted_at,
            status=existing.status,
            correlation_id=correlation_id,
        )

    if row.confirmed_at:
        raise stale()
    if row.revision != body.revision:
        raise stale()

    policy = active_policy(db, lock=lock)
    if (
        policy.sequence != body.schema_version
        or row.schema_version != body.schema_version
    ):
        raise IntakeError(
            409,
            "SCHEMA_CHANGED",
            "Policy changed since your draft. Review the updated requirements.",
        )

    draft_data = row.draft
    if draft_data.get("ready_to_confirm") is False:
        raise IntakeError(
            422, "DRAFT_INCOMPLETE", "Complete complaint intake before registering."
        )
    draft = Draft.model_validate(draft_data["draft"])

    missing = [
        name
        for name in ("description", "locality", "taluka", "urgency")
        if not getattr(draft, name)
    ]
    if missing:
        raise IntakeError(
            422,
            "DRAFT_INCOMPLETE",
            f"Missing required fields: {', '.join(missing)}",
        )

    # Resolve category and validate it exists in active policy.
    cat = (
        db.scalar(
            select(CategoryPolicy).where(
                CategoryPolicy.version_id == policy.id,
                CategoryPolicy.category_id == draft.category_id_suggestion,
            )
        )
        if draft.category_id_suggestion
        else None
    )

    if cat is None:
        raise IntakeError(
            422,
            "CATEGORY_REQUIRED",
            "Add more details so the complaint can be matched to an active category.",
        )
    return row, policy, draft, cat


@traced_step("grievance-confirmation", "chain")
def confirm(
    db: Session,
    actor: Principal,
    session_id: str,
    body: Confirmation,
    correlation_id: str,
    *,
    channel="web",
) -> Receipt:
    """Register a confirmed draft as a Grievance. Idempotent on client_submission_id."""
    with db.begin():
        snapshot = _validate_confirmation(
            db, actor, session_id, body, correlation_id, channel, lock=False
        )
        if isinstance(snapshot, Receipt):
            return snapshot
        version_id = snapshot[1].id
        configuration = snapshot[1].configuration
        confirmed_draft = snapshot[2]
        # Refresh the locked reads even in sessions with expire_on_commit=False.
        db.expire_all()

    advice = registration.prepare(
        db, confirmed_draft, version_id, correlation_id, configuration
    )
    with db.begin():
        current = _validate_confirmation(
            db, actor, session_id, body, correlation_id, channel, lock=True
        )
        if isinstance(current, Receipt):
            return current
        row, policy, draft, cat = current
        if policy.id != version_id or draft != confirmed_draft:
            raise stale()
        draft_data = row.draft
        decision = registration.decide(db, policy, cat, draft, advice)
        status = decision.status
        category_id = cat.category_id
        priority = decision.priority
        sla_days = cat.sla_days

        now = func.now()
        # Compute baseline due_at as Python datetime for the Receipt response.
        py_now = datetime.now(timezone.utc)
        due_at_py = py_now + timedelta(days=sla_days)

        payload_hash = hashlib.sha256(
            json.dumps(
                {
                    "draft": draft_data["draft"],
                    "device_location": draft_data["device_location"],
                }
                if draft_data.get("device_location")
                else draft_data["draft"],
                sort_keys=True,
            ).encode()
        ).hexdigest()

        ref = "GRV-" + uuid4().hex[:16].upper()

        grievance = Grievance(
            reference=ref,
            citizen_id=actor.user_id,
            session_id=row.id,
            client_submission_id=body.client_submission_id,
            payload_hash=payload_hash,
            version_id=policy.id,
            category_id=category_id,
            original_version_id=policy.id,
            original_category_id=category_id,
            facts=draft_data["draft"],
            priority=priority,
            priority_inputs={
                "sla_days": sla_days,
                "category_id": category_id,
                "decision": decision.details,
                **(
                    {"device_location": draft_data["device_location"]}
                    if status == "REGISTERED" and draft_data.get("device_location")
                    else {}
                ),
            },
            status=status,
            baseline_due_at=due_at_py,
            due_at=due_at_py,
            escalation_level=0,
            revision=1,
        )
        db.add(grievance)
        row.confirmed_at = now
        db.flush()
        for evidence in staged_evidence(db, actor, row, draft.attachments):
            evidence.grievance_id = grievance.id

        if status == "REGISTERED" and advice.vector is not None:
            grouping = attach(
                db,
                grievance,
                advice.vector,
                VERSION,
                draft.taluka,
                draft.locality,
                GroupingRules.model_validate(configuration.get("grouping", {})),
            )
            grievance.priority_inputs = {
                **grievance.priority_inputs,
                "grouping": {
                    "reason": grouping.reason,
                    "similarity": grouping.similarity,
                },
            }
            if grouping.incident_id is None:
                status = grievance.status = "HUMAN_REVIEW"
                decision = registration.Decision(
                    decision.priority, grouping.reason, decision.details
                )
        if (
            status == "REGISTERED"
            and grievance.incident_id
            and decision.details.get("tasks")
        ):
            create_plan(db, grievance, decision.details["tasks"], correlation_id)
        registration.record(db, grievance, decision, advice, correlation_id)
        publish(db, grievance, "REGISTERED", {"status": status})
        if status == "HUMAN_REVIEW":
            publish(db, grievance, "HUMAN_REVIEW")
        if status == "AWAITING_CONFIRMATION":
            publish(db, grievance, "RESOLUTION_REPORTED")
        token = issue_tracking(db, actor, grievance.id)

        return Receipt(
            grievance_id=str(grievance.id),
            reference=ref,
            submitted_at=py_now,
            status=status,
            tracking_secret=token,
            correlation_id=correlation_id,
        )
