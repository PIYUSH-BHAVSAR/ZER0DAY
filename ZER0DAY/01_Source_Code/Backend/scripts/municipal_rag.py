"""Inspect PDFs or ingest explicitly approved manifest entries.

Run from backend/ with `python -m scripts.municipal_rag inspect` or
`python -m scripts.municipal_rag ingest`. The source manifest is reviewed
manually. Pending entries are never indexed.
"""

import argparse
import json
from datetime import date, datetime
from hashlib import sha256
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.database import make_engine
from app.rag.municipal.pipeline import DocumentMetadata, extract_chunks, ingest

PDF_DIR = Path(__file__).resolve().parents[2] / "data" / "municipal_pdfs"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["inspect", "ingest"])
    parser.add_argument("--ocr-language", help="Inspect with Tesseract language codes, e.g. mar+eng")
    args = parser.parse_args()
    entries = json.loads((PDF_DIR / "sources.json").read_text(encoding="utf-8"))
    if args.action == "inspect":
        for entry in entries:
            chunks, unreadable = extract_chunks(
                PDF_DIR / entry["file"], ocr_language=args.ocr_language
            )
            print(f"{entry['file']}: chunks={len(chunks)} unreadable_pages={unreadable}")
        return

    approved = [entry for entry in entries if entry["review_status"] == "approved"]
    if not approved:
        parser.error("No approved documents in sources.json")
    engine = make_engine()
    try:
        with Session(engine) as db, db.begin():
            for entry in approved:
                metadata = DocumentMetadata(
                    issuer=entry["issuer"], title=entry["title"],
                    source=entry["source"], version=entry["version"],
                    scope=entry["scope"],
                    effective_date=date.fromisoformat(entry["effective_date"]),
                    approved_at=datetime.fromisoformat(entry["approved_at"]),
                )
                path = PDF_DIR / entry["file"]
                reviewed_pages = None
                if entry.get("reviewed_pages"):
                    review = json.loads((PDF_DIR / entry["reviewed_pages"]).read_text(encoding="utf-8"))
                    if sha256(path.read_bytes()).hexdigest() != review["sha256"]:
                        raise ValueError("PDF changed after page review")
                    reviewed_pages = {int(page): content for page, content in review["pages"].items()}
                count = ingest(
                    db, path, metadata,
                    ocr_language=entry.get("ocr_language"),
                    reviewed_pages=reviewed_pages,
                )
                print(f"{entry['file']}: chunks={count}")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
