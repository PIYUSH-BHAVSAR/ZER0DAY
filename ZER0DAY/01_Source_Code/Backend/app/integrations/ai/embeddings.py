"""Multilingual E5-small dense embeddings on CPU."""

from functools import lru_cache
from typing import Literal

import numpy as np
from huggingface_hub import hf_hub_download
from onnxruntime import InferenceSession, SessionOptions
from tokenizers import Tokenizer

from app.integrations.observability.tracing import observation

MODEL = "intfloat/multilingual-e5-small"
DIMENSIONS = 384
# Pin the tokenizer and ONNX weights to the same model repository revision.
REVISION = "614241f622f53c4eeff9890bdc4f31cfecc418b3"
VERSION = f"{MODEL}@{REVISION}:onnx-mean-l2"


@lru_cache(maxsize=1)
def load_model():
    tokenizer = Tokenizer.from_file(
        hf_hub_download(MODEL, "tokenizer.json", revision=REVISION)
    )
    tokenizer.enable_truncation(max_length=512)
    tokenizer.enable_padding(pad_id=1, pad_token="<pad>")
    options = SessionOptions()
    options.intra_op_num_threads = 2
    return tokenizer, InferenceSession(
        hf_hub_download(MODEL, "onnx/model.onnx", revision=REVISION),
        sess_options=options,
        providers=["CPUExecutionProvider"],
    )


def embed(texts: list[str], *, role: Literal["query", "passage"]) -> list[list[float]]:
    if role not in {"query", "passage"} or any(not text.strip() for text in texts):
        raise ValueError("Expected nonempty text and a valid embedding role")
    if not texts:
        return []
    with observation(
        "local-e5",
        kind="embedding",
        model=MODEL,
        input={"items": len(texts), "role": role},
    ) as span:
        tokenizer, session = load_model()
        vectors = []
        fields = {
            "input_ids": "ids",
            "attention_mask": "attention_mask",
            "token_type_ids": "type_ids",
        }
        for offset in range(0, len(texts), 32):
            encoded = tokenizer.encode_batch(
                [f"{role}: {text}" for text in texts[offset : offset + 32]]
            )
            feed = {
                i.name: np.asarray(
                    [getattr(row, fields[i.name]) for row in encoded], dtype=np.int64
                )
                for i in session.get_inputs()
            }
            hidden = session.run(["last_hidden_state"], feed)[0]
            mask = feed["attention_mask"][..., None]
            pooled = (hidden * mask).sum(axis=1) / mask.sum(axis=1)
            norms = np.linalg.norm(pooled, axis=1, keepdims=True)
            if (
                pooled.shape[1] != DIMENSIONS
                or not np.isfinite(pooled).all()
                or (norms == 0).any()
            ):
                raise ValueError("Unexpected embedding data")
            vectors.extend((pooled / norms).tolist())
        if span:
            span.update(
                output={
                    "items": len(vectors),
                    "dimensions": DIMENSIONS,
                    "version": VERSION,
                }
            )
        return vectors
