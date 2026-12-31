import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.mark.parametrize(
    "path",
    ["work-orders", "admin/analytics", "super-admin/health", "citizen/cases/example"],
)
def test_signed_out_request(path):
    response = TestClient(app).get("/api/" + path)
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
    assert response.headers["cache-control"] == "no-store"
