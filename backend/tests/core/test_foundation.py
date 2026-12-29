import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import app


def test_health_and_contract():
    with TestClient(app) as client:
        response = client.get("/api/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}
        assert client.get("/docs").status_code == 200
        spec = Path(__file__).resolve().parents[3] / "contracts/openapi.json"
        assert client.get("/openapi.json").json() == json.loads(spec.read_text())


def test_env(monkeypatch):
    monkeypatch.setenv("DEMO_MODE", "true")
    assert Settings().demo_mode
