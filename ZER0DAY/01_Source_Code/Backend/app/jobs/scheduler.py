"""Single application scheduler with PostgreSQL coordination across processes."""

import logging

from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy import func, select
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.database import make_engine
from app.integrations.channels.email import ReviewEmailDelivery
from app.integrations.channels.email import configured as email_configured
from app.integrations.channels.whatsapp.cloud import WhatsAppDelivery, configured
from app.integrations.channels.whatsapp.queue import drain_incoming
from app.integrations.channels.whatsapp.replies import drain_replies
from app.integrations.ports.channels import DeliveryPort
from app.jobs.sla import utc_now
from app.services.escalation.service import scan
from app.services.notifications.reminders import check
from app.services.notifications.worker import SimulatedDelivery, drain, expand_sla_jobs

log = logging.getLogger(__name__)


def tick(engine, delivery: DeliveryPort | None = None):
    factory = sessionmaker(engine)
    if delivery is None and not settings.mock_integrations and email_configured():
        drain(
            factory,
            ReviewEmailDelivery(engine),
            channels=["email"],
            template="HUMAN_REVIEW",
        )
    if settings.whatsapp_case_updates_only:
        if not settings.mock_integrations and configured():
            drain(
                factory, WhatsAppDelivery(engine), channels=["whatsapp"], case_only=True
            )
        return
    if settings.whatsapp_webhook_test_mode:
        if not settings.mock_integrations and configured():
            drain_incoming(engine, factory)
            drain_replies(factory)
        return
    with factory() as db, db.begin():
        locked = db.scalar(select(func.pg_try_advisory_xact_lock(71420613014)))
        if not locked:
            return
        now = utc_now()
        scan(db, now, "scheduled-sla")
        check(db, now)
    expand_sla_jobs(factory)
    if delivery is not None:
        drain(factory, delivery)
    elif settings.mock_integrations:
        drain(factory, SimulatedDelivery())
    elif configured():
        drain_incoming(engine, factory)
        drain(factory, WhatsAppDelivery(engine), channels=["whatsapp"])
        drain_replies(factory)
    # Live delivery requires an explicitly configured DeliveryPort implementation.


def start():
    scheduler = BackgroundScheduler(timezone="UTC")

    def run():
        engine = None
        try:
            engine = make_engine()
            tick(engine)
        except Exception as error:
            log.error("Scheduled tick failed (%s)", type(error).__name__)
        finally:
            if engine:
                engine.dispose()

    scheduler.add_job(
        run,
        "interval",
        seconds=60,
        id="grievance-maintenance",
        max_instances=1,
        coalesce=True,
    )
    scheduler.start()
    return scheduler
