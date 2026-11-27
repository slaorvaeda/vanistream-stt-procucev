from abc import ABC, abstractmethod
from collections.abc import AsyncIterator
from dataclasses import dataclass

from app.schemas.stt import ProviderInfo


@dataclass(slots=True)
class TranscriptChunk:
    """Normalized streaming transcript unit emitted by any STT provider."""

    text: str
    is_final: bool
    language: str | None = None
    start_ms: int = 0
    end_ms: int = 0
    confidence: float | None = None


class BaseSTTSession(ABC):
    """Active bidirectional streaming session for a single client connection."""

    @abstractmethod
    async def start(self) -> None:
        """Open upstream connection or initialize inference state."""

    @abstractmethod
    async def send_audio(self, pcm_bytes: bytes) -> None:
        """Feed 16kHz mono 16-bit signed little-endian PCM bytes."""

    @abstractmethod
    async def finish_audio(self) -> None:
        """Signal end of user audio stream and flush pending audio."""

    @abstractmethod
    def events(self) -> AsyncIterator[TranscriptChunk]:
        """Yield normalized TranscriptChunk objects as they arrive."""

    @abstractmethod
    async def close(self) -> None:
        """Release resources cleanly."""


class BaseSTTProvider(ABC):
    """Factory/descriptor for a Speech-to-Text backend."""

    @abstractmethod
    def info(self) -> ProviderInfo:
        """Return capability and availability metadata for UI & discovery."""

    @abstractmethod
    def create_session(self, language_mode: str = "auto") -> BaseSTTSession:
        """Create a new streaming session configured for the requested language mode."""
