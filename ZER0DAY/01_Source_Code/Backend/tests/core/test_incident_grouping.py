from datetime import datetime, timezone
from unittest.mock import Mock
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.models.grievance import Grievance
from app.services.incidents.grouping import (
    GroupingRules,
    attach,
    locality_key,
    onset_window,
    same_location,
    same_time_phase,
    usable_gps,
)


def test_ambiguous_incidents_require_review():
    db = Mock()
    first, second = uuid4(), uuid4()
    instant = datetime(2026, 12, 30, 10, tzinfo=timezone.utc)
    facts = {"duration": "yesterday"}
    db.execute.return_value.all.return_value = [
        (first, 0.10, facts, instant, "nanded|ward 1", {}),
        (second, 0.11, facts, instant, "nanded|ward 1", {}),
    ]
    grievance = Grievance(
        id=uuid4(), category_id="C003", facts=facts, submitted_at=instant
    )
    result = attach(
        db, grievance, [1.0] * 384, "test", "Nanded", " Ward  1 ", GroupingRules()
    )
    assert result.reason == "AMBIGUOUS_INCIDENT"
    assert grievance.incident_id is None
    db.add.assert_not_called()
    assert db.execute.call_count == 2


def test_locality_and_rules():
    assert locality_key(" Nanded ", "Ward  1") == "nanded|ward 1"
    with pytest.raises(ValidationError):
        GroupingRules(window_hours=0)


@pytest.mark.parametrize(
    ("first", "second", "matches"),
    [
        ("2 days", "3 days", True),
        ("2 days", "today", False),
        ("2 days", "2 days", False),
        ("today", "yesterday", True),
        ("today morning", "yesterday evening", False),
        ("२ दिवस", "2026-12-28", True),
        ("unknown", "unknown", False),
        (None, "yesterday", False),
    ],
)
def test_incident_time_phase(first, second, matches):
    left = datetime(2026, 12, 30, 10, tzinfo=timezone.utc)
    right = datetime(2026, 12, 31, 10, tzinfo=timezone.utc)
    assert (
        same_time_phase(onset_window(first, left), onset_window(second, right))
        is matches
    )


def test_temporal_mismatch_does_not_select_the_top_semantic_match():
    db = Mock()
    wrong_time, right_time = uuid4(), uuid4()
    instant = datetime(2026, 12, 30, 10, tzinfo=timezone.utc)
    facts = {"duration": "today morning"}
    db.execute.return_value.all.return_value = [
        (wrong_time, 0.01, {"duration": "yesterday"}, instant, "nanded|ward 1", {}),
        (right_time, 0.09, facts, instant, "nanded|ward 1", {}),
    ]
    grievance = Grievance(
        id=uuid4(), category_id="C003", facts=facts, submitted_at=instant
    )
    result = attach(
        db, grievance, [1.0] * 384, "test", "Nanded", "Ward 1", GroupingRules()
    )
    assert result.incident_id == right_time
    assert result.reason == "MATCHED_ACTIVE_INCIDENT"


def test_missing_onset_matches_recent_report_without_inventing_a_start():
    db = Mock()
    incident_id = uuid4()
    instant = datetime(2026, 12, 30, 10, tzinfo=timezone.utc)
    db.execute.return_value.all.return_value = [
        (incident_id, 0.08, {}, instant, "nanded|ward 1", {}),
    ]
    grievance = Grievance(id=uuid4(), category_id="C003", facts={}, submitted_at=instant)
    result = attach(db, grievance, [1.0] * 384, "test", "Nanded", "Ward 1", GroupingRules())
    assert result.incident_id == incident_id
    assert result.reason == "MATCHED_ACTIVE_INCIDENT"


def test_gps_matching_uses_distance_before_text_location():
    real = {"latitude": 19.15, "longitude": 77.30, "accuracy_m": 10}
    near = {**real, "latitude": 19.15018}
    far = {**real, "latitude": 19.15021}
    assert same_location("a", "b", real, near)
    assert not same_location("a", "a", real, far)
    assert usable_gps({"device_location": {**real, "accuracy_m": 200}}) is None
    assert same_location("a", "a", real, None)
    assert not same_location("a", "b", real, None)
