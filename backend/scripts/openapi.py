import json
from pathlib import Path

from app.main import app

output = Path(__file__).resolve().parents[2] / "contracts/openapi.json"
output.write_text(json.dumps(app.openapi(), indent=2) + "\n", encoding="utf8")
