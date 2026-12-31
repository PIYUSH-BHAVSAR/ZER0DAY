"""Group confirmed reports using local semantic evidence and transaction locks."""

import re
import unicodedata
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from math import asin, cos, radians, sin, sqrt
from uuid import UUID
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.grievance import Grievance, GrievanceEmbedding
from app.models.incident import Incident


class GroupingRules(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    window_hours: int = Field(default=48, gt=0, le=720)
    similarity: float = Field(default=0.88, ge=0, le=1)
    ambiguity_margin: float = Field(default=0.03, ge=0, le=1)


@dataclass(frozen=True)
class Grouping:
    incident_id: UUID | None
    reason: str
    similarity: float | None = None


def locality_key(taluka: str, locality: str) -> str:
    return "|".join(" ".join(part.casefold().split()) for part in (taluka, locality))


LOCAL_ZONE = ZoneInfo("Asia/Kolkata")
UNIT_HOURS = {
    **dict.fromkeys(("hour", "hours", "hr", "hrs", "तास", "घंटा", "घंटे"), 1),
    **dict.fromkeys(("day", "days", "दिवस", "दिन"), 24),
    **dict.fromkeys(("week", "weeks", "आठवडा", "आठवडे", "सप्ताह", "हफ्ते"), 168),
}
DAY_WORDS = {"today": 0, "आज": 0, "yesterday": 1, "काल": 1, "बीते कल": 1}
PHASE_HOURS = {
    "morning": 6,
    "afternoon": 12,
    "evening": 17,
    "night": 21,
    "सकाळ": 6,
    "सुबह": 6,
    "दुपार": 12,
    "दोपहर": 12,
    "शाम": 17,
    "रात": 21,
}


def onset_window(duration: str | None, reported_at: datetime | None):
    """Return a half-open interval for the reported start, in local civil time."""
    if not duration or not reported_at or reported_at.tzinfo is None:
        return None
    reported = reported_at.astimezone(LOCAL_ZONE)
    text = unicodedata.normalize("NFKC", duration).casefold().strip(" .")
    text = "".join(str(unicodedata.decimal(c)) if c.isdecimal() else c for c in text)
    day = reported.replace(hour=0, minute=0, second=0, microsecond=0)
    phrase = re.sub(r"^(?:since|from)\s+", "", text)
    for label, offset in DAY_WORDS.items():
        if phrase == label or phrase.startswith(label + " "):
            phase = phrase[len(label) :].strip()
            start = day - timedelta(days=offset)
            if not phase:
                return start, start + timedelta(days=1)
            if phase not in PHASE_HOURS:
                return None
            hour = PHASE_HOURS[phase]
            end_hour = next((h for h in (12, 17, 21, 24) if h > hour))
            return start + timedelta(hours=hour), start + timedelta(hours=end_hour)
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", phrase):
        try:
            start = datetime.fromisoformat(phrase).replace(tzinfo=LOCAL_ZONE)
        except ValueError:
            return None
        return (start, start + timedelta(days=1)) if start <= reported else None
    match = re.fullmatch(
        r"(?:(?:for|about|around|past|last|लगभग)\s+)*(\d{1,3}|a|an|one)\s+([^\s]+)(?:\s+(?:ago|से|पासून))?",
        phrase,
    )
    if not match or match[2] not in UNIT_HOURS:
        return None
    age = int(match[1]) if match[1].isdigit() else 1
    unit = UNIT_HOURS[match[2]]
    if not age:
        return None
    start = reported - timedelta(hours=unit * age)
    if unit == 1:
        return start - timedelta(minutes=30), start + timedelta(minutes=30)
    start = start.replace(hour=0, minute=0, second=0, microsecond=0)
    return start, start + timedelta(days=1)


def same_time_phase(first, second) -> bool:
    return bool(
        first and second and max(first[0], second[0]) < min(first[1], second[1])
    )


MAX_GPS_ACCURACY_M = 50
MAX_INCIDENT_DISTANCE_M = 70 * 0.3048


def usable_gps(priority_inputs):
    location = (priority_inputs or {}).get("device_location")
    if location and 0 < location["accuracy_m"] <= MAX_GPS_ACCURACY_M:
        return location
    return None


def same_location(key, candidate_key, current, candidate):
    if not current or not candidate:
        return key == candidate_key
    lat1, lat2 = (radians(point["latitude"]) for point in (current, candidate))
    longitude_gap = radians(candidate["longitude"] - current["longitude"])
    haversine = (
        sin((lat2 - lat1) / 2) ** 2
        + cos(lat1) * cos(lat2) * sin(longitude_gap / 2) ** 2
    )
    distance_m = 2 * 6_371_000 * asin(sqrt(min(1.0, haversine)))
    return distance_m <= MAX_INCIDENT_DISTANCE_M


def attach(
    db: Session,
    grievance: Grievance,
    vector: list[float],
    model_version: str,
    taluka: str,
    locality: str,
    rules: GroupingRules,
) -> Grouping:
    """Run inside the registration transaction, before inserting its embedding."""
    key = locality_key(taluka, locality)
    current_gps = usable_gps(grievance.priority_inputs)
    # Nearby GPS reports can use different locality labels, so share the category lock.
    lock_key = f"incident:{grievance.category_id}"
    db.execute(select(func.pg_advisory_xact_lock(func.hashtextextended(lock_key, 0))))
    reported_at = grievance.submitted_at or datetime.now(timezone.utc)
    cutoff = reported_at - timedelta(hours=rules.window_hours)
    current_window = onset_window((grievance.facts or {}).get("duration"), reported_at)
    distance = GrievanceEmbedding.embedding.cosine_distance(vector)
    rows = db.execute(
            select(
                Incident.id,
                distance.label("distance"),
                Grievance.facts,
                Grievance.submitted_at,
                Incident.locality,
                Grievance.priority_inputs,
            )
            .join(Grievance, Grievance.incident_id == Incident.id)
            .join(GrievanceEmbedding, GrievanceEmbedding.grievance_id == Grievance.id)
            .where(
                Incident.category_id == grievance.category_id,
                True if current_gps else Incident.locality == key,
                Incident.closed_at.is_(None),
                Grievance.submitted_at >= cutoff,
                GrievanceEmbedding.model_version == model_version,
                Grievance.id != grievance.id,
                distance <= 1 - rules.similarity,
            )
            .order_by(distance)
        ).all()
    scores = {}
    for (
        incident_id,
        distance_value,
        facts,
        submitted_at,
        candidate_key,
        candidate_inputs,
    ) in rows:
        if not same_location(
            key, candidate_key, current_gps, usable_gps(candidate_inputs)
        ):
            continue
        candidate_window = onset_window((facts or {}).get("duration"), submitted_at)
        # Reports without an onset can still describe the same recent, open
        # incident. Never merge a known incompatible onset into that fallback.
        compatible_time = (
            same_time_phase(current_window, candidate_window)
            if current_window and candidate_window
            else abs((reported_at - submitted_at).total_seconds()) <= 24 * 3600
        )
        if compatible_time:
            scores.setdefault(incident_id, 1 - float(distance_value))
    ranked = sorted(scores.items(), key=lambda item: item[1], reverse=True)
    if len(ranked) > 1 and ranked[0][1] - ranked[1][1] < rules.ambiguity_margin:
        return Grouping(None, "AMBIGUOUS_INCIDENT", ranked[0][1])
    if ranked:
        incident_id, score = ranked[0]
        reason = "MATCHED_ACTIVE_INCIDENT"
    else:
        incident = Incident(category_id=grievance.category_id, locality=key)
        db.add(incident)
        db.flush()
        incident_id, score, reason = incident.id, None, "NEW_INCIDENT"
    grievance.incident_id = incident_id
    db.add(
        GrievanceEmbedding(
            grievance_id=grievance.id, model_version=model_version, embedding=vector
        )
    )
    return Grouping(incident_id, reason, score)
