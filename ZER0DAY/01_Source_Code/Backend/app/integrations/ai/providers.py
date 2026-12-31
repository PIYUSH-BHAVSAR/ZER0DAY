"""Configure typed model calls and classify temporary provider failures."""

from functools import lru_cache
from typing import Any, Literal

from langchain_core.exceptions import OutputParserException
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_groq import ChatGroq
from pydantic import BaseModel, ValidationError

from app.core.config import settings
from app.integrations.observability.tracing import observation

Provider = Literal["gemini", "groq"]


class ModelUnavailable(RuntimeError):
    pass


class InvalidModelOutput(RuntimeError):
    pass


def temporary_failure(error: Exception) -> bool:
    import httpx

    # The LangChain Gemini adapter wraps Google API errors in its own exception.
    for failure in (error, error.__cause__):
        if isinstance(failure, (TimeoutError, ConnectionError, httpx.TransportError)):
            return True
        if any(
            getattr(failure, attr, None) in (408, 429, 500, 502, 503, 504)
            for attr in ("code", "status_code")
        ):
            return True
    return False


@lru_cache(maxsize=2)
def client(provider: Provider):
    if provider == "gemini":
        key = settings.gemini_api_key.get_secret_value()
        if not key:
            raise ValueError("GEMINI_API_KEY is required")
        return ChatGoogleGenerativeAI(
            model=settings.gemini_model,
            api_key=key,
            vertexai=False,
            timeout=12,
            max_retries=0,
            max_output_tokens=1024,
        )
    key = settings.groq_api_key.get_secret_value()
    if not key:
        raise ValueError("GROQ_API_KEY is required")
    return ChatGroq(
        model=settings.groq_model,
        api_key=key,
        timeout=12,
        max_retries=0,
        max_tokens=1024,
    )


def generate(provider: Provider, messages: list, schema: type[BaseModel]) -> BaseModel:
    model_name = settings.gemini_model if provider == "gemini" else settings.groq_model
    with observation(
        provider, kind="generation", model=model_name, input={"schema": schema.__name__}
    ) as span:
        try:
            options = {"method": "json_schema", "include_raw": True}
            if provider == "groq":
                options["strict"] = True
            result = (
                client(provider)
                .with_structured_output(schema, **options)
                .invoke(messages)
            )
            usage = result["raw"].usage_metadata or {}
            if span:
                span.update(
                    usage_details={
                        key: usage[key]
                        for key in ("input_tokens", "output_tokens", "total_tokens")
                        if key in usage
                    }
                )
            if result["parsing_error"] or result["parsed"] is None:
                raise InvalidModelOutput("Structured response failed validation")
            parsed: Any = result["parsed"]
            value = schema.model_validate(parsed, strict=True)
            if span:
                span.update(output={"status": "validated", "schema": schema.__name__})
            return value
        except Exception as error:
            if span:
                span.update(level="ERROR", status_message=type(error).__name__)
            if isinstance(
                error, (InvalidModelOutput, OutputParserException, ValidationError)
            ):
                raise InvalidModelOutput(
                    "Structured response failed validation"
                ) from None
            if temporary_failure(error):
                raise ModelUnavailable("Temporary provider failure") from None
            raise RuntimeError(
                f"{provider} model request failed ({type(error).__name__})"
            ) from None
