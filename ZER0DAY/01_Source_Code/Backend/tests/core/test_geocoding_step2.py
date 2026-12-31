from pydantic import SecretStr

from app.services.intake import geocoding


def _result(address: str, locality: str):
    return {
        "formattedAddress": address,
        "addressComponents": [
            {"longText": "India", "types": ["country"]},
            {"longText": "Nanded", "types": ["administrative_area_level_3"]},
            {"longText": "Nanded", "types": ["administrative_area_level_4"]},
            {"longText": locality, "types": ["neighborhood"]},
        ],
    }


def test_typed_place_uses_verified_nanded_result(monkeypatch):
    monkeypatch.setattr(geocoding.settings, "google_maps_api_key", SecretStr("test"))
    monkeypatch.setattr(
        geocoding, "_google", lambda endpoint: [_result("Bhagyanagar, Nanded", "Bhagyanagar")]
    )
    assert geocoding.resolve_place("Bhagyanagar", {"Nanded"}) == {
        "locality": "Bhagyanagar", "taluka": "Nanded"
    }


def test_unresolved_landmark_does_not_become_city(monkeypatch):
    monkeypatch.setattr(geocoding.settings, "google_maps_api_key", SecretStr("test"))
    monkeypatch.setattr(
        geocoding, "_google", lambda endpoint: [_result("Nanded, Maharashtra", "Nanded")]
    )
    assert geocoding.resolve_place("Demo Ward bus stop", {"Nanded"}) == {}


def test_reported_place_phrase_resolves_explicit_name(monkeypatch):
    monkeypatch.setattr(geocoding.settings, "google_maps_api_key", SecretStr("test"))
    endpoints = []

    def lookup(endpoint):
        endpoints.append(endpoint)
        return [_result("Vishnupuri, Nanded", "Vishnupuri")]

    monkeypatch.setattr(geocoding, "_google", lookup)
    assert geocoding.resolve_place("near Vishnupuri in Nanded", {"Nanded"}) == {
        "locality": "Vishnupuri", "taluka": "Nanded"
    }
    assert "near" not in endpoints[0].lower()
