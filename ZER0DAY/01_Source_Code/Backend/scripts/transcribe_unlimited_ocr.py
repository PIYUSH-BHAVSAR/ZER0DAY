"""Transcribe PDFs through a locally served Baidu Unlimited-OCR-2 model.

Run from backend/ after starting the model's SGLang server on localhost.
Drafts retain original page numbers and PDF hashes. They require review before
municipal ingestion. This script never approves or indexes model output.
"""

import argparse
import base64
import hashlib
import json
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import ProxyHandler, Request, build_opener

import pymupdf


def transcribe(path: Path, endpoint: str, model: str, output: Path):
    url = urlparse(endpoint)
    if url.scheme != "http" or url.hostname not in {"localhost", "127.0.0.1", "::1"}:
        raise ValueError("Use a local HTTP inference endpoint")
    opener = build_opener(ProxyHandler({}))
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    output.mkdir(parents=True, exist_ok=True)
    with pymupdf.open(path) as pdf:
        for page in pdf:
            destination = output / f"page-{page.number + 1:04}.json"
            if destination.exists():
                previous = json.loads(destination.read_text(encoding="utf-8"))
                if previous["sha256"] != digest or previous["model"] != model:
                    raise ValueError(f"Existing draft has a different source or model: {destination}")
                continue
            image = page.get_pixmap(matrix=pymupdf.Matrix(1.7, 1.7)).tobytes("png")
            encoded = base64.b64encode(image).decode("ascii")
            payload = {
                "model": model,
                "messages": [{
                    "role": "user",
                    "content": [
                        {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{encoded}"}},
                        {"type": "text", "text": "<PAGE><image>Multi page parsing."},
                    ],
                }],
                "temperature": 0,
                "max_tokens": 8192,
                "skip_special_tokens": False,
            }
            request = Request(
                endpoint.rstrip("/") + "/v1/chat/completions",
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
            )
            with opener.open(request, timeout=600) as response:
                choice = json.load(response)["choices"][0]
            if choice.get("finish_reason") == "length":
                raise ValueError(f"Model output truncated on page {page.number + 1}")
            content = choice["message"]["content"]
            if not content or not content.strip():
                raise ValueError(f"Empty model output on page {page.number + 1}")
            draft = {
                "file": path.name,
                "sha256": digest,
                "model": model,
                "page": page.number + 1,
                "status": "unreviewed",
                "text": content,
            }
            destination.write_text(json.dumps(draft, ensure_ascii=False, indent=2), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("pdf", type=Path)
    parser.add_argument("--endpoint", default="http://127.0.0.1:10000")
    parser.add_argument("--model", default="baidu/Unlimited-OCR-2")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    transcribe(args.pdf, args.endpoint, args.model, args.output)


if __name__ == "__main__":
    main()
