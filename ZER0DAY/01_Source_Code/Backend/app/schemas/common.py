from datetime import timedelta
from typing import Annotated, Generic, Literal, TypeVar

from pydantic import (
    AfterValidator,
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    NonNegativeInt,
    PositiveInt,
    StringConstraints,
)


def utc(value):
    if value.utcoffset() != timedelta(0):
        raise ValueError("UTC timestamp required")
    return value


Timestamp = Annotated[AwareDatetime, AfterValidator(utc)]
Text = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4096)
]
Id = Annotated[str, StringConstraints(pattern=r"^[a-zA-Z0-9_.:-]{1,128}$")]
Language = Literal["mr", "hi", "en"]
Priority = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
Score = Annotated[float, Field(ge=0, le=1)]
T = TypeVar("T")


class Contract(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)


class Result(Contract):
    correlation_id: Id


class Page(Result, Generic[T]):
    items: list[T]
    total: NonNegativeInt
    page: PositiveInt
    page_size: Annotated[int, Field(ge=1, le=100)]


class Command(Contract):
    expected_version: PositiveInt
    command_id: Id
