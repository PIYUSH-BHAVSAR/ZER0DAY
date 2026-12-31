"""Private local storage for staged intake evidence."""

from hashlib import sha256
from uuid import uuid4

from sqlalchemy import func, select

from app.core.config import settings
from app.models.evidence import Evidence
from app.services.intake.conversation import IntakeError, owned

MAX_UPLOAD_BYTES = 5 * 1024 * 1024
SIGNATURES = {
    "image/png": b"\x89PNG\r\n\x1a\n",
    "image/jpeg": b"\xff\xd8\xff",
    "application/pdf": b"%PDF-",
}


def stage(db, actor, session_id, channel, content_type, content):
    if content_type not in SIGNATURES or not content.startswith(
        SIGNATURES[content_type]
    ):
        raise IntakeError(415, "UNSUPPORTED_FILE", "Upload a PNG, JPEG or PDF.")

    identifier = uuid4()
    path = settings.intake_upload_dir / identifier.hex
    written = False
    try:
        with db.begin():
            row = owned(db, actor, session_id, lock=True, channel=channel)
            if row.confirmed_at:
                raise IntakeError(
                    409, "STALE_DRAFT", "The draft has already been confirmed."
                )
            count = db.scalar(
                select(func.count())
                .select_from(Evidence)
                .where(Evidence.session_id == row.id, Evidence.stage == "INTAKE")
            )
            if count >= 5:
                raise IntakeError(
                    422, "TOO_MANY_ATTACHMENTS", "Five files are already staged."
                )
            path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
            with path.open("xb") as handle:
                written = True
                handle.write(content)
            db.add(
                Evidence(
                    id=identifier,
                    session_id=row.id,
                    uploader_id=actor.user_id,
                    stage="INTAKE",
                    object_key=identifier.hex,
                    sha256=sha256(content).hexdigest(),
                    assessment={
                        "content_type": content_type,
                        "size_bytes": len(content),
                    },
                )
            )
    except Exception:
        if written:
            path.unlink(missing_ok=True)
        raise
    return str(identifier)
