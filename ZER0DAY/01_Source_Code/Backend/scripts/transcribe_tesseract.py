"""Create resumable, unreviewed page-level OCR drafts for municipal PDFs."""

import argparse
import hashlib
import json
from pathlib import Path

import pymupdf


def transcribe(path: Path, output: Path):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    output.mkdir(parents=True, exist_ok=True)
    with pymupdf.open(path) as pdf:
        for page in pdf:
            destination = output / f"page-{page.number + 1:04}.json"
            if destination.exists():
                previous = json.loads(destination.read_text(encoding="utf-8"))
                if previous["sha256"] != digest or previous["language"] != "mar+eng":
                    raise ValueError(f"Source or OCR settings changed: {destination}")
                continue
            textpage = page.get_textpage_ocr(language="mar+eng", full=True, dpi=300)
            result = {
                "file": path.name,
                "sha256": digest,
                "page": page.number + 1,
                "engine": "tesseract",
                "language": "mar+eng",
                "dpi": 300,
                "status": "unreviewed",
                "text": page.get_text(textpage=textpage),
            }
            temporary = destination.with_suffix(".tmp")
            temporary.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
            temporary.replace(destination)
            print(f"{path.name}: page {page.number + 1}/{len(pdf)}", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path, help="PDF file or directory of PDFs")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    files = sorted(args.source.glob("*.pdf")) if args.source.is_dir() else [args.source]
    for path in files:
        transcribe(path, args.output / path.stem)


if __name__ == "__main__":
    main()
