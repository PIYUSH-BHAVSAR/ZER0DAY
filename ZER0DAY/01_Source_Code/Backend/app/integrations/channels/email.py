"""Deliver human-review notices using the configured transactional SMTP relay."""

import asyncio
import smtplib
import ssl
from email.message import EmailMessage
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.grievance import Grievance
from app.models.identity import ContactPreference, User
from app.schemas.notifications import DeliveryEvent, DeliveryOutcome
from app.services.notifications.outbox import render


def configured():
    return bool(
        settings.smtp_host
        and settings.smtp_user
        and settings.smtp_password.get_secret_value()
        and settings.smtp_from_email
        and settings.smtp_use_tls
    )


class ReviewEmailDelivery:
    def __init__(self, engine):
        self.engine = engine

    async def send(self, event: DeliveryEvent) -> DeliveryOutcome:
        return await asyncio.to_thread(self._send, event)

    def _send(self, event: DeliveryEvent) -> DeliveryOutcome:
        def outcome(status, error=None, retryable=False):
            return DeliveryOutcome(
                event_id=event.event_id,
                status=status,
                mode="ACTUAL",
                provider_ref=None,
                retryable=retryable,
                error_code=error,
            )

        if (
            event.channel != "email"
            or event.template != "HUMAN_REVIEW"
            or not configured()
        ):
            return outcome("FAILED", "EMAIL_NOT_CONFIGURED")
        with Session(self.engine) as db:
            owner = db.get(User, UUID(event.recipient_ref))
            grievance = db.get(Grievance, UUID(event.grievance_id))
            contact = db.get(ContactPreference, UUID(event.recipient_ref))
            if (
                not owner
                or not owner.active
                or not grievance
                or grievance.citizen_id != owner.id
                or not contact
                or not contact.verified_at
                or contact.channel != "email"
            ):
                return outcome("FAILED", "EMAIL_NOT_VERIFIED")
            recipient, reference = contact.destination, grievance.reference

        message = EmailMessage()
        message["From"] = settings.smtp_from_email
        message["To"] = recipient
        title = render("HUMAN_REVIEW", event.language)
        message["Subject"] = f"{title} | {reference}"
        instructions = {
            "en": "Sign in to Nanded Citizen Connect and open Track your grievance for updates.",
            "mr": "अद्यतनांसाठी Nanded Citizen Connect मध्ये प्रवेश करून तक्रारीची स्थिती पहा.",
            "hi": "अपडेट देखने के लिए Nanded Citizen Connect में साइन इन करें और शिकायत की स्थिति देखें।",
        }
        message.set_content(f"{title}\n{reference}\n\n{instructions[event.language]}")
        sending = False
        accepted = False
        try:
            with smtplib.SMTP(
                settings.smtp_host, settings.smtp_port, timeout=8
            ) as relay:
                relay.starttls(context=ssl.create_default_context())
                relay.login(
                    settings.smtp_user, settings.smtp_password.get_secret_value()
                )
                sending = True
                relay.send_message(message)
                # An accepted DATA response remains valid even if QUIT fails.
                accepted = True
            return outcome("ACCEPTED")
        except smtplib.SMTPRecipientsRefused as error:
            retry = any(400 <= code < 500 for code, _ in error.recipients.values())
            return outcome("FAILED", "SMTP_RECIPIENT_REFUSED", retry)
        except smtplib.SMTPResponseException as error:
            if accepted:
                return outcome("ACCEPTED")
            return outcome("FAILED", "SMTP_REJECTED", 400 <= error.smtp_code < 500)
        except (smtplib.SMTPException, OSError):
            if accepted:
                return outcome("ACCEPTED")
            return outcome(
                "UNKNOWN" if sending else "FAILED", "SMTP_UNAVAILABLE", not sending
            )
