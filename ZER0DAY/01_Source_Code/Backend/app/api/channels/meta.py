"""Official Meta WhatsApp webhook. Raw bytes are authenticated before parsing."""

import hmac
import json
import re
from datetime import datetime, timezone
from hashlib import sha256

from fastapi import APIRouter, HTTPException, Query, Request, Response
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.api.dependencies import engine
from app.core.config import settings
from app.integrations.channels.whatsapp import cloud, inbound
from app.models.audit_outbox import Job
from app.services.notifications import subscriptions

router = APIRouter(prefix="/channels/whatsapp/meta", tags=["WhatsApp Cloud"])


@router.get("/webhook")
def verify(
    mode: str = Query("", alias="hub.mode"),
    token: str = Query("", alias="hub.verify_token"),
    challenge: str = Query("", alias="hub.challenge"),
):
    expected = settings.whatsapp_verify_token.get_secret_value()
    if mode != "subscribe" or not expected or not hmac.compare_digest(token, expected):
        raise HTTPException(403, "Verification failed")
    return Response(challenge, media_type="text/plain")


def process_payload(payload):
    if payload.get("object") != "whatsapp_business_account":
        return
    for entry in payload.get("entry", []):
        if str(entry.get("id")) != settings.whatsapp_business_account_id:
            continue
        for change in entry.get("changes", []):
            value = change.get("value", {})
            if (
                str(value.get("metadata", {}).get("phone_number_id"))
                != settings.whatsapp_phone_number_id
            ):
                continue
            for status in value.get("statuses", []):
                inbound.status_update(
                    engine(), str(status.get("id", "")), status.get("status", "")
                )
            for message in value.get("messages", []):
                sender = str(message.get("from", ""))
                identifier = str(message.get("id", ""))
                text = message.get("text", {}).get("body", "")
                if message.get("type") != "text" or not re.fullmatch(
                    r"\d{8,15}", sender
                ):
                    continue
                if (
                    not identifier
                    or not isinstance(text, str)
                    or not text.strip()
                    or len(text) > 4096
                ):
                    continue
                try:
                    timestamp = datetime.fromtimestamp(
                        int(message["timestamp"]), timezone.utc
                    )
                except (KeyError, ValueError, OverflowError, OSError):
                    continue
                key = sha256(identifier.encode()).hexdigest()
                with Session(engine()) as db, db.begin():
                    if subscriptions.handle(db, sender, text, timestamp):
                        continue
                    db.execute(
                        insert(Job)
                        .values(
                            job_key=f"wa-inbound:{key}",
                            kind="WHATSAPP_INBOUND",
                            due_at=datetime.now(timezone.utc),
                            status="PENDING",
                            payload={
                                "sender": sender,
                                "id": identifier,
                                "text": text,
                                "received_at": timestamp.isoformat(),
                                "attempts": 0,
                            },
                        )
                        .on_conflict_do_nothing(index_elements=["job_key"])
                    )


@router.post("/webhook")
async def webhook(request: Request):
    if (
        not cloud.configured()
        or not settings.whatsapp_business_account_id
        or settings.mock_integrations
    ):
        raise HTTPException(503, "Live WhatsApp is not enabled")
    raw = bytearray()
    async for chunk in request.stream():
        if len(raw) + len(chunk) > 1024 * 1024:
            raise HTTPException(413, "Payload too large")
        raw.extend(chunk)
    if not cloud.valid_signature(
        bytes(raw), request.headers.get("X-Hub-Signature-256", "")
    ):
        raise HTTPException(403, "Invalid signature")
    try:
        payload = json.loads(raw)
        if not isinstance(payload, dict):
            raise ValueError
        await run_in_threadpool(process_payload, payload)
    except (ValueError, TypeError, KeyError, AttributeError):
        raise HTTPException(400, "Invalid webhook payload") from None
    return {"status": "ok"}
