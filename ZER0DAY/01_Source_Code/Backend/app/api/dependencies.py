from functools import lru_cache

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.auth import Identity, InvalidSession, verify
from app.core.database import make_engine
from app.schemas.auth import Principal
from app.services.identity import principal

engine = lru_cache(maxsize=1)(make_engine)
bearer = HTTPBearer(auto_error=False)


def session():
    with Session(engine()) as db:
        yield db


def authenticated(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> Identity:
    if not credentials:
        raise InvalidSession
    return verify(credentials.credentials)


def current_user(
    identity: Identity = Depends(authenticated), db: Session = Depends(session)
) -> Principal:
    result = principal(db, identity)
    db.commit()
    return result
