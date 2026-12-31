"""Meta Cloud API transport. Credentials never enter logs or notification payloads."""

import hashlib
import hmac
import json
import re
from datetime import datetime, timedelta, timezone
from uuid import UUID

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.audit_outbox import Notification
from app.models.grievance import Grievance
from app.models.identity import ContactPreference
from app.schemas.notifications import DeliveryEvent, DeliveryOutcome
from app.services.notifications.outbox import case_status, scoped_destination


def configured():
    return bool(
        settings.whatsapp_token.get_secret_value()
        and settings.whatsapp_phone_number_id
        and settings.whatsapp_app_secret.get_secret_value()
        and settings.whatsapp_verify_token.get_secret_value()
        and settings.whatsapp_provider == "meta_cloud"
    )


def valid_signature(body: bytes, signature: str) -> bool:
    secret = settings.whatsapp_app_secret.get_secret_value()
    if not secret:
        return False
    expected = "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def send_message(destination: str, content: dict):
    phone = settings.whatsapp_phone_number_id
    version = settings.whatsapp_graph_version
    if not re.fullmatch(r"\d{5,25}", phone) or not re.fullmatch(r"v\d+\.\d+", version):
        raise ValueError("Invalid WhatsApp configuration")
    if not re.fullmatch(r"\+?\d{8,15}", destination):
        raise ValueError("Invalid WhatsApp destination")
    return httpx.post(
        f"https://graph.facebook.com/{version}/{phone}/messages",
        headers={
            "Authorization": "Bearer " + settings.whatsapp_token.get_secret_value()
        },
        json={
            "messaging_product": "whatsapp",
            "to": destination.lstrip("+"),
            **content,
        },
        timeout=15,
    )


class WhatsAppDelivery:
    def __init__(self, engine):
        self.engine = engine

    async def send(self, event: DeliveryEvent) -> DeliveryOutcome:
        import asyncio

        return await asyncio.to_thread(self._send, event)

    def _send(self, event):
        def outcome(status, retryable=False, ref=None, error=None):
            return DeliveryOutcome(
                event_id=event.event_id,
                status=status,
                mode="ACTUAL",
                provider_ref=ref,
                retryable=retryable,
                error_code=error,
            )

        if (
            event.channel != "whatsapp"
            or not configured()
            or settings.mock_integrations
        ):
            return outcome("FAILED", error="NOT_CONFIGURED")
        try:
            templates = json.loads(settings.whatsapp_templates)
            template = templates.get(event.template, {}).get(event.language)
            lang = {"en": "en_US", "mr": "mr", "hi": "hi"}[event.language]
            content = None
            parameters = None
            with Session(self.engine) as db:
                row = db.get(Notification, UUID(event.event_id))
                if row and row.payload.get("subscription_id"):
                    sub = scoped_destination(db, row)
                    if not sub or row.status != "PROCESSING":
                        return outcome("FAILED", error="OPTED_OUT")
                    g = db.get(Grievance, sub.grievance_id)
                    if (
                        str(g.citizen_id) != event.recipient_ref
                        or str(g.id) != event.grievance_id
                    ):
                        return outcome("FAILED", error="INVALID_RECIPIENT")
                    destination = sub.destination
                    label = case_status(row)
                    if (
                        timedelta(0)
                        <= datetime.now(timezone.utc) - sub.verified_at
                        < timedelta(hours=24)
                    ):
                        stop = {
                            "en": "Reply STOP UPDATES to stop all complaint updates.",
                            "mr": "सर्व तक्रारींच्या सूचना बंद करण्यासाठी STOP UPDATES पाठवा.",
                            "hi": "सभी शिकायतों की सूचनाएँ बंद करने के लिए STOP UPDATES भेजें।",
                        }[event.language]
                        content = {
                            "type": "text",
                            "text": {
                                "body": f"Nanded Citizen Connect · {g.reference}\n{label}\n{stop}"
                            },
                        }
                    else:
                        template = templates.get("CASE_UPDATE", {}).get(event.language)
                        parameters = [
                            {
                                "type": "body",
                                "parameters": [
                                    {"type": "text", "text": g.reference},
                                    {"type": "text", "text": label},
                                ],
                            }
                        ]
                else:
                    pref = db.get(ContactPreference, UUID(event.recipient_ref))
                    if not pref or not pref.verified_at or pref.channel != "whatsapp":
                        return outcome("FAILED", error="CONTACT_NOT_VERIFIED")
                    destination = pref.destination
            if content is None:
                if not isinstance(template, str) or not template:
                    return outcome("FAILED", error="TEMPLATE_NOT_CONFIGURED")
                spec = {"name": template, "language": {"code": lang}}
                if parameters:
                    spec["components"] = parameters
                content = {"type": "template", "template": spec}
            response = send_message(destination, content)
            if response.is_error:
                return outcome(
                    "FAILED",
                    response.status_code == 429 or response.status_code >= 500,
                    error="META_REJECTED",
                )
            ref = response.json()["messages"][0]["id"]
            return outcome("ACCEPTED", ref=ref)
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
            # A timeout may have been accepted upstream. Avoid automatic duplicate sends.
            return outcome("UNKNOWN", error="META_OUTCOME_UNKNOWN")
