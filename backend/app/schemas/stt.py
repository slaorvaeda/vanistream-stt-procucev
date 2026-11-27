from typing import Literal

from pydantic import BaseModel, Field


class ProviderInfo(BaseModel):
    """Metadata describing an STT provider exposed to the client."""

    id: str
    name: str
    kind: Literal["cloud_api", "self_hosted_opensource", "mock"]
    description: str
    available: bool
    unavailable_reason: str | None = None
    supports_streaming: bool = True
    supported_languages: list[str] = Field(default_factory=lambda: ["auto", "hi-en", "hi", "en"])


class WSControlMessage(BaseModel):
    """Inbound JSON control message from WebSocket client."""

    action: Literal["start", "stop", "ping"]
    language_mode: str = "auto"
    provider: str | None = None
    auto_save: bool = True
    title: str | None = None
    tags: list[str] = Field(default_factory=list)


class WSTranscriptEvent(BaseModel):
    """Outbound JSON event streamed to WebSocket client."""

    type: Literal["ready", "interim", "final", "saved", "pong", "error", "closed"]
    text: str | None = None
    language: str | None = None
    start_ms: int | None = None
    end_ms: int | None = None
    provider: str | None = None
    transcription_id: str | None = None
    message: str | None = None
