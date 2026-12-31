from typing import Literal
from uuid import UUID

from pydantic import (
    Field,
    JsonValue,
    PositiveInt,
    field_validator,
    model_validator,
)

from .common import Contract, Id, Language, Result, Text, Timestamp


class DeviceLocation(Contract):
    latitude: float = Field(ge=-90, le=90, allow_inf_nan=False)
    longitude: float = Field(ge=-180, le=180, allow_inf_nan=False)
    accuracy_m: float = Field(ge=0, allow_inf_nan=False)
    device_timestamp: Timestamp = Field(strict=False)


class Message(Contract):
    session_id: Id | None
    message_id: Id
    channel: Literal["web"]
    language: Language
    text: Text | None
    attachments: list[Id]
    location: DeviceLocation | None = None

    @model_validator(mode="after")
    def content(self):
        if not self.text and not self.attachments and self.location is None:
            raise ValueError("Message, location or staged attachment required")
        return self


class ChannelMessage(Message):
    channel: Literal["ivr", "whatsapp"]


class Draft(Contract):
    original_text: Text | None
    description: Text | None
    category_id_suggestion: Id | None
    locality: Text | None
    taluka: Text | None
    duration: Text | None
    urgency: Text | None
    severity: Text | None
    affected_population: Text | None
    attachments: list[Id]
    custom_fields: dict[str, JsonValue]


class SessionView(Result):
    session_id: Id
    assistant_message: Text
    draft: Draft
    missing_fields: list[Text]
    schema_version: PositiveInt
    revision: PositiveInt
    ready_to_confirm: bool

    @model_validator(mode="after")
    def consistent(self):
        if self.ready_to_confirm and self.missing_fields:
            raise ValueError("Incomplete draft")
        return self


class Confirmation(Contract):
    revision: PositiveInt
    schema_version: PositiveInt
    client_submission_id: UUID = Field(strict=False)
    confirmed: Literal[True]

    @field_validator("confirmed", mode="before")
    @classmethod
    def explicit(cls, value):
        if value is not True:
            raise ValueError("Explicit confirmation required")
        return value


class Receipt(Result):
    grievance_id: Id
    reference: Id
    submitted_at: Timestamp
    status: Literal["REGISTERED", "ASSIGNED", "HUMAN_REVIEW", "AWAITING_CONFIRMATION"]
    tracking_secret: Text | None = None
