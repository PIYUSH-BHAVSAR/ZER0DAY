"""One-shot SLA worker entry point for the shared scheduler."""

from uuid import uuid4

from sqlalchemy.orm import Session

from app.core.database import make_engine
from app.services.escalation.service import scan, utc_now


def run():
    engine = make_engine()
    try:
        with Session(engine) as db, db.begin():
            return scan(db, utc_now(), str(uuid4()))
    finally:
        engine.dispose()


if __name__ == "__main__":
    print(run())
