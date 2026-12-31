from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class VoiceExtraction(BaseModel):
    model_config = ConfigDict(extra="forbid")
    intent: Literal["complaint", "information", "correction", "confirm", "unclear"]
    description: str | None = Field(default=None, max_length=4096)
    category_id_suggestion: str | None = Field(default=None, max_length=128)
    spoken_location: str | None = Field(default=None, max_length=4096)
    locality: str | None = Field(default=None, max_length=4096)
    taluka: str | None = Field(default=None, max_length=4096)
    duration: str | None = Field(default=None, max_length=4096)
    urgency: str | None = Field(default=None, max_length=4096)
    severity: str | None = Field(default=None, max_length=4096)
    affected_population: str | None = Field(default=None, max_length=4096)
