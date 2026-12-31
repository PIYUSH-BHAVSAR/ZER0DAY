import re
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

Role = Literal[
    "officer", "supervisor", "senior_officer", "reviewer", "admin", "super_admin"
]
Channel = Literal["sms", "whatsapp", "email", "voice"]


class Grant(BaseModel):
    model_config = ConfigDict(frozen=True)
    role: Role
    department_id: str | None


class Principal(BaseModel):
    user_id: UUID
    guest: bool
    grants: tuple[Grant, ...] = ()


class ContactInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    channel: Channel
    destination: str = Field(min_length=3, max_length=254, repr=False)
    consent: bool = Field(strict=True)

    @model_validator(mode="after")
    def validate_contact(self):
        pattern = (
            r"[^@\s]+@[^@\s]+\.[^@\s]+"
            if self.channel == "email"
            else r"\+[1-9][0-9]{7,14}"
        )
        if (
            not self.consent
            or not re.fullmatch(pattern, self.destination)
            or not self.destination.isprintable()
        ):
            raise ValueError(
                "Consent and a valid email or international phone number are required"
            )
        return self


class ContactStatus(BaseModel):
    channel: Channel
    verified: bool


class AuthError(BaseModel):
    code: str
    message: str
    correlation_id: str
    retryable: bool
    fields: dict[str, str] = {}
