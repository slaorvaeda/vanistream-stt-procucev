import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class TranscriptionSegmentIn(BaseModel):
    """Input payload for a timestamped transcript segment."""

    sequence_index: int = Field(default=0, ge=0)
    text: str = Field(..., min_length=1)
    language: str | None = Field(default=None, max_length=32)
    start_ms: int = Field(default=0, ge=0)
    end_ms: int = Field(default=0, ge=0)
    confidence: float | None = Field(default=None, ge=0.0, le=1.0)


class TranscriptionSegmentOut(BaseModel):
    """Serialized transcript segment."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    sequence_index: int
    text: str
    language: str | None
    start_ms: int
    end_ms: int
    confidence: float | None
    created_at: datetime


class TranscriptionCreate(BaseModel):
    """Payload to create a transcription record via REST."""

    title: str | None = Field(default=None, max_length=255)
    full_text: str = Field(default="")
    language_mode: str = Field(default="auto", max_length=32)
    detected_languages: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    provider: str = Field(default="gemini_live", max_length=64)
    duration_seconds: float = Field(default=0.0, ge=0.0)
    status: Literal["recording", "completed", "failed"] = "completed"
    segments: list[TranscriptionSegmentIn] = Field(default_factory=list)


class TranscriptionUpdate(BaseModel):
    """Partial update payload for editing an existing transcription."""

    title: str | None = Field(default=None, min_length=1, max_length=255)
    full_text: str | None = Field(default=None)
    language_mode: str | None = Field(default=None, max_length=32)
    detected_languages: list[str] | None = None
    tags: list[str] | None = None
    status: Literal["recording", "completed", "failed"] | None = None


class TranscriptionOut(BaseModel):
    """Full transcription detail including segments."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    full_text: str
    language_mode: str
    detected_languages: list[str]
    tags: list[str]
    provider: str
    duration_seconds: float
    status: str
    created_at: datetime
    updated_at: datetime
    segments: list[TranscriptionSegmentOut] = Field(default_factory=list)


class TranscriptionListItem(BaseModel):
    """Lightweight transcription summary for dashboard lists."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    full_text: str
    language_mode: str
    detected_languages: list[str]
    tags: list[str]
    provider: str
    duration_seconds: float
    status: str
    created_at: datetime
    updated_at: datetime
