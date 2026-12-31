from datetime import datetime, timezone
from hashlib import sha256
from types import SimpleNamespace

import pymupdf
import pytest

from app.agents.verification.assessment import assess, distance_metres, image_hash


def sample_image():
    doc = pymupdf.open()
    page = doc.new_page(width=120, height=100)
    page.draw_rect(pymupdf.Rect(10, 10, 70, 80), fill=(0.2, 0.5, 0.8))
    return page.get_pixmap().tobytes("png")


def test_hash_and_reuse_signals():
    content = sample_image()
    fingerprint = image_hash(content, "image/png")
    assert len(fingerprint) == 16
    previous = SimpleNamespace(
        sha256=sha256(content).hexdigest(), perceptual_hash=fingerprint, gps=None
    )
    result = assess(content, fingerprint, [previous], None, None)
    assert {"EXACT_REUSE", "MISSING_LOCATION", "MISSING_CAPTURE_TIME"} <= set(
        result["flags"]
    )
    assert result["decision"] == "HUMAN_REVIEW"
    assert image_hash(content, "image/png", 0.2)
    with pytest.raises(ValueError):
        image_hash(b"not an image", "image/png")


def test_location_and_future_timestamp():
    a = {"latitude": 19.1, "longitude": 77.3, "accuracy": 10}
    b = {"latitude": 19.2, "longitude": 77.3, "accuracy": 10}
    assert distance_metres(a, b) > 10_000
    previous = SimpleNamespace(sha256="other", perceptual_hash=None, gps=b)
    result = assess(
        b"x",
        "0000000000000000",
        [previous],
        a,
        datetime.max.replace(tzinfo=timezone.utc),
    )
    assert {"LOCATION_MISMATCH", "FUTURE_CAPTURE_TIME"} <= set(result["flags"])
