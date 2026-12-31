"""Resolve consented approximate coordinates into Nanded intake fields."""

import re
from functools import lru_cache
from threading import Lock
from time import monotonic
from urllib.parse import quote

import httpx

from app.core.config import settings

_lock = Lock()
_last_request = float("-inf")


class LookupUnavailable(Exception):
    """Lookup was rate-limited or temporarily unavailable."""


def _google(endpoint: str):
    key = settings.google_maps_api_key.get_secret_value()
    if not key:
        return []
    try:
        response = httpx.get(
            "https://geocode.googleapis.com/v4/geocode/" + endpoint,
            headers={
                "X-Goog-Api-Key": key,
                "X-Goog-FieldMask": "results.formattedAddress,results.addressComponents",
            },
            timeout=8.0,
        )
        response.raise_for_status()
        return response.json().get("results", [])
    except (httpx.HTTPError, ValueError):
        return []


def _google_fields(results, talukas):
    supported = {name.casefold(): name for name in talukas}
    for result in results:
        components = result.get("addressComponents", [])
        def component(kind):
            return next(
                (item.get("longText") for item in components if kind in item.get("types", [])),
                None,
            )

        country = component("country")
        district = component("administrative_area_level_3")
        if country != "India" or not district or district.casefold().removesuffix(" district") != "nanded":
            continue
        taluka_name = str(component("administrative_area_level_4") or "").casefold().removesuffix(" taluka")
        taluka = supported.get(taluka_name)
        locality = next(
            (name for kind in ("neighborhood", "sublocality_level_2", "sublocality_level_1", "locality") if (name := component(kind))),
            None,
        )
        if taluka and locality:
            return {"taluka": taluka, "locality": locality}
    return {}


def resolve_place(place: str, talukas):
    if not settings.google_maps_api_key.get_secret_value() or not place.strip():
        return {}
    # Intake may extract a citizen's relation phrase rather than the place name.
    # Keep only the explicitly named place; never infer a missing landmark.
    named = re.sub(r"^(?:near|at|in|by)\s+", "", place.strip(), flags=re.I)
    named = re.sub(r"\s+in\s+Nanded(?:\s+(?:district|taluka))?$", "", named, flags=re.I)
    results = _google("address/" + quote(named + ", Nanded, Maharashtra, India", safe=""))
    # Reject broad city matches for an unresolved landmark.
    landmark = named.split(",", 1)[0]
    def compact(value):
        return re.sub(r"[^\w]", "", value.casefold())
    matched = [
        result
        for result in results
        if compact(landmark) in compact(str(result.get("formattedAddress", "")))
    ]
    return _google_fields(matched, talukas)


@lru_cache(maxsize=512)
def _address(latitude: float, longitude: float):
    global _last_request
    if not _lock.acquire(blocking=False):
        raise LookupUnavailable
    try:
        if monotonic() - _last_request < 1:
            raise LookupUnavailable
        _last_request = monotonic()
        response = httpx.get(
            "https://nominatim.openstreetmap.org/reverse",
            params={"lat": latitude, "lon": longitude, "format": "jsonv2", "zoom": 14},
            headers={
                "User-Agent": "HackFusion-NandedCitizenConnect/0.3 (municipal grievance demo)",
                "Accept-Language": "en",
            },
            timeout=3.0,
        )
        response.raise_for_status()
        address = response.json().get("address")
        return address if isinstance(address, dict) else {}
    finally:
        _lock.release()


def _name(value):
    return (
        value.strip()
        if isinstance(value, str) and 0 < len(value.strip()) <= 100
        else ""
    )


def fields_from_address(address, talukas):
    district = _name(address.get("state_district")).casefold()
    if (
        address.get("country_code") != "in"
        or district.removesuffix(" district") != "nanded"
    ):
        return {}
    supported = {name.casefold(): name for name in talukas}
    fields = {}
    for key in ("subdistrict", "county", "municipality", "city"):
        name = (
            _name(address.get(key))
            .casefold()
            .removesuffix(" taluka")
            .removesuffix(" tehsil")
        )
        if name in supported:
            fields["taluka"] = supported[name]
            break
    for key in (
        "neighbourhood",
        "suburb",
        "quarter",
        "village",
        "hamlet",
        "town",
        "city",
    ):
        if name := _name(address.get(key)):
            fields["locality"] = name
            break
    return fields


def resolve_location(location, talukas):
    # Approximate lookup only. Exact incident coordinates stay in HackFusion.
    if settings.google_maps_api_key.get_secret_value():
        fields = _google_fields(
            _google(f"location/{round(location.latitude, 3)},{round(location.longitude, 3)}"),
            talukas,
        )
        if fields:
            return fields
    try:
        address = _address(round(location.latitude, 3), round(location.longitude, 3))
    except (LookupUnavailable, httpx.HTTPError, ValueError, AttributeError):
        return {}
    return fields_from_address(address, talukas)
