import pytest

from app.core.database import Base, postgres_url
from app.core.exceptions import ConfigurationError
from scripts.schema import OUTPUT, render
from scripts.seed import load, parse, validate


def test_sql_is_current():
    sql = render()
    assert OUTPUT.read_text(encoding="utf8") == sql
    for name in Base.metadata.tables:
        assert "CREATE TABLE " + name + " (" in sql
    assert sql.endswith("COMMIT;\n")


@pytest.mark.parametrize(
    "host", ["db.example.supabase.co", "aws-0-test.pooler.supabase.com"]
)
def test_supabase(host):
    url = postgres_url(f"postgresql://postgres:example%40value@{host}:5432/postgres")
    assert url.drivername == "postgresql+psycopg"
    assert url.query["sslmode"] == "require"
    assert url.password == "example@value"
    assert "example@value" not in str(url)
    with pytest.raises(ConfigurationError):
        postgres_url(f"postgresql://user@{host}:6543/postgres")


def test_supplied_pack():
    rows, _, _ = load()
    assert list(map(len, rows)) == [20, 30, 800]
    assert sum(r["resolution_date"] is None for r in rows[2]) == 304
    assert all(not r["is_real_contact"] for r in rows[0])


@pytest.mark.parametrize("flag", ["sensitive", "identity_hiding"])
def test_independent_policy_flags(flag):
    (d, c, h), _, _ = load()
    c[0].update(sensitive=False, identity_hiding=False, auto_resolution_allowed=True)
    c[0][flag] = True
    with pytest.raises(ValueError, match="unsafe"):
        validate(d, c, h)


def test_orphan():
    (d, c, h), _, _ = load()
    h[0]["department_id"] = "missing"
    with pytest.raises(ValueError, match="missing reference"):
        validate(d, c, h)


def test_invalid_header():
    with pytest.raises(ValueError, match="headers"):
        list(parse("department_directory", b"bad_header"))
