"""Validate and import the synthetic V1 pack in a single transaction."""

import csv
import hashlib
from datetime import date
from io import StringIO
from pathlib import Path
from uuid import uuid4

import sqlalchemy as sa

from app.core.database import make_engine
from app.models.history import HistoricalGrievance
from app.models.policy import CategoryPolicy, Department, PolicyVersion, SeedBatch

ROOT = Path(__file__).resolve().parents[2] / "data/seed"
SOURCES = {
    "department_directory": Department.__table__,
    "grievance_category_master": CategoryPolicy.__table__,
    "mock_grievance_history": HistoricalGrievance.__table__,
}


def parse(name, raw):
    cols = SOURCES[name].c
    expected = [
        col.name
        for col in cols
        if col.name not in {"version_id", "batch_id", "required_fields"}
    ]
    reader = csv.DictReader(StringIO(raw.decode("utf-8-sig"), newline=""), strict=True)
    if reader.fieldnames != expected:
        raise ValueError(f"{name}: invalid headers")
    seen = set()
    for row in reader:
        if None in row or None in row.values():
            raise ValueError(f"{name}:{reader.line_num}: invalid width")
        for key, val in row.items():
            col = cols[key]
            try:
                if not val.strip():
                    if not col.nullable:
                        raise ValueError
                    row[key] = None
                elif isinstance(col.type, sa.Boolean):
                    row[key] = {"true": True, "false": False}[val.lower()]
                elif isinstance(col.type, sa.Date):
                    row[key] = date.fromisoformat(val)
                elif isinstance(col.type, sa.Integer):
                    row[key] = int(val)
                    if row[key] <= 0:
                        raise ValueError
                elif key.endswith("_id") and val.strip() != val:
                    raise ValueError
            except (ValueError, KeyError):
                raise ValueError(f"{name}:{reader.line_num}: invalid {key}") from None
        pk = row[expected[0]]
        if pk in seen:
            raise ValueError(f"{name}:{reader.line_num}: duplicate ID")
        seen.add(pk)
        yield row
    if not seen:
        raise ValueError(f"{name}: empty input")


def validate(departments, categories, history):
    directory = {r["department_id"]: r for r in departments}
    policies = {r["category_id"]: r for r in categories}
    for i, r in enumerate(departments, 2):
        if r["is_real_contact"]:
            raise ValueError(f"directory:{i}: real contact forbidden")
    for i, r in enumerate(categories, 2):
        dept = directory.get(r["responsible_department_id"])
        if not dept or dept["department_name"] != r["responsible_department"]:
            raise ValueError(f"master:{i}: invalid department")
        if (r["sensitive"] or r["identity_hiding"]) and r["auto_resolution_allowed"]:
            raise ValueError(f"master:{i}: unsafe auto-resolution")
    for i, r in enumerate(history, 2):
        policy = policies.get(r["category_id"])
        if not policy or r["department_id"] not in directory:
            raise ValueError(f"history:{i}: missing reference")
        for key in (
            "category",
            "subcategory",
            "sensitive",
            "identity_hiding",
            "sla_days",
        ):
            if r[key] != policy[key]:
                raise ValueError(f"history:{i}: inconsistent {key}")
        if r["department_id"] != policy["responsible_department_id"]:
            raise ValueError(f"history:{i}: inconsistent department")
        end = r["resolution_date"]
        if (
            (end and end < r["submission_date"])
            or bool(end) != bool(r["resolution_text"])
            or bool(end) != (r["status"] in {"Resolved", "Closed"})
        ):
            raise ValueError(f"history:{i}: invalid resolution")
        if r["data_origin"] != "SYNTHETIC_DEMO" or (
            r["ai_auto_closed"] and not policy["auto_resolution_allowed"]
        ):
            raise ValueError(f"history:{i}: invalid origin or closure")


def load(folder=ROOT):
    raw = [(folder / (name + ".csv")).read_bytes() for name in SOURCES]
    rows = [list(parse(name, data)) for name, data in zip(SOURCES, raw)]
    validate(*rows)
    return (
        rows,
        hashlib.sha256(b"".join(hashlib.sha256(b).digest() for b in raw)).hexdigest(),
        hashlib.sha256(raw[1]).hexdigest(),
    )


def seed(engine, folder=ROOT):
    rows, checksum, master_hash = load(folder)
    departments, categories, history = rows
    counts = {k: len(v) for k, v in zip(SOURCES, rows)}
    batch, version = uuid4(), uuid4()
    with engine.begin() as conn:
        conn.execute(
            sa.text("LOCK TABLE hackfusion.seed_batches IN SHARE ROW EXCLUSIVE MODE")
        )
        existing = conn.scalar(
            sa.select(SeedBatch.id).where(SeedBatch.checksum == checksum)
        )
        if existing:
            return "Already imported", counts
        if conn.scalar(sa.select(PolicyVersion.id).limit(1)):
            raise ValueError(
                "Policy data exists. Review differences before changing V1."
            )
        conn.execute(
            sa.insert(SeedBatch).values(
                id=batch, checksum=checksum, source="SYNTHETIC_DEMO", counts=counts
            )
        )
        conn.execute(sa.insert(Department), departments)
        conn.execute(
            sa.insert(PolicyVersion).values(
                id=version,
                sequence=1,
                checksum=master_hash,
                active=True,
                configuration={},
            )
        )
        conn.execute(
            sa.insert(CategoryPolicy),
            [dict(r, version_id=version, required_fields=[]) for r in categories],
        )
        conn.execute(
            sa.insert(HistoricalGrievance),
            [dict(r, version_id=version, batch_id=batch) for r in history],
        )
    return "Imported", counts


if __name__ == "__main__":
    print(*seed(make_engine()))
