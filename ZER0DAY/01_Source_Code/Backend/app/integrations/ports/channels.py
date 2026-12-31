"""Proposed in-process boundary. Adapters authenticate callbacks before invoking intake."""

from typing import Protocol

from app.schemas.auth import Principal
from app.schemas.intake import ChannelMessage, Confirmation, Receipt, SessionView
from app.schemas.notifications import DeliveryEvent, DeliveryOutcome


class IntakePort(Protocol):
    async def receive(
        self, actor: Principal, message: ChannelMessage
    ) -> SessionView: ...
    async def resume(self, actor: Principal, session_id: str) -> SessionView: ...
    async def confirm(
        self, actor: Principal, session_id: str, request: Confirmation
    ) -> Receipt: ...


class DeliveryPort(Protocol):
    async def send(self, event: DeliveryEvent) -> DeliveryOutcome: ...
