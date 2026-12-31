"""Verify bearer tokens with the configured Supabase Auth service."""

import re
from dataclasses import dataclass, field
from uuid import UUID

import httpx
from pydantic import BaseModel, StrictBool, ValidationError

from app.core.config import settings


class InvalidSession(Exception):
    pass


class AuthUnavailable(Exception):
    pass


class AuthUser(BaseModel):
    id: UUID
    is_anonymous: StrictBool
    email: str | None = None
    email_confirmed_at: str | None = None
    phone: str | None = None
    phone_confirmed_at: str | None = None


@dataclass(frozen=True)
class Identity:
    subject: str
    guest: bool
    email: str | None = field(default=None, repr=False)
    phone: str | None = field(default=None, repr=False)


def verify(token: str) -> Identity:
    url = settings.supabase_url.rstrip("/")
    key = settings.supabase_publishable_key.get_secret_value()
    if not key or not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", url):
        raise AuthUnavailable
    if len(token) > 16384 or not re.fullmatch(r"[a-zA-Z0-9._-]+", token):
        raise InvalidSession
    try:
        response = httpx.get(
            url + "/auth/v1/user",
            headers={"apikey": key, "Authorization": "Bearer " + token},
            timeout=5,
            follow_redirects=False,
        )
        if response.status_code in (401, 403):
            raise InvalidSession
        if response.status_code != 200:
            raise AuthUnavailable
        user = AuthUser.model_validate_json(response.content)
    except (httpx.HTTPError, ValidationError, ValueError):
        raise AuthUnavailable from None
    return Identity(
        "supabase:" + str(user.id),
        user.is_anonymous,
        user.email if user.email_confirmed_at else None,
        "+" + user.phone.lstrip("+")
        if user.phone and user.phone_confirmed_at
        else None,
    )
