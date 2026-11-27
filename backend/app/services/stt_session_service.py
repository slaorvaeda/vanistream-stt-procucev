import time

from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.transcription import TranscriptionCreate, TranscriptionOut, TranscriptionSegmentIn
from app.services.transcription_service import TranscriptionService


class STTSessionBuffer:
    """Accumulates finalized transcript chunks during a live WebSocket session."""

    def __init__(
        self,
        *,
        provider_id: str,
        language_mode: str = "auto",
        title: str | None = None,
        tags: list[str] | None = None,
    ) -> None:
        self.provider_id = provider_id
        self.language_mode = language_mode
        self.title = title
        self.tags = tags or []
        self.started_at = time.monotonic()
        self.segments: list[TranscriptionSegmentIn] = []
        self.detected_languages: list[str] = []

    def add_final_chunk(
        self,
        *,
        text: str,
        language: str | None,
        start_ms: int,
        end_ms: int,
        confidence: float | None = None,
    ) -> None:
        cleaned = text.strip()
        if not cleaned:
            return
        self.segments.append(
            TranscriptionSegmentIn(
                sequence_index=len(self.segments),
                text=cleaned,
                language=language,
                start_ms=start_ms,
                end_ms=end_ms,
                confidence=confidence,
            )
        )
        if language and language not in self.detected_languages:
            self.detected_languages.append(language)

    @property
    def full_text(self) -> str:
        return " ".join(seg.text for seg in self.segments).strip()

    @property
    def duration_seconds(self) -> float:
        return round(max(0.0, time.monotonic() - self.started_at), 2)

    async def persist(self, db: AsyncSession) -> TranscriptionOut | None:
        if not self.full_text:
            return None
        service = TranscriptionService(db)
        payload = TranscriptionCreate(
            title=self.title,
            full_text=self.full_text,
            language_mode=self.language_mode,
            detected_languages=self.detected_languages,
            tags=self.tags,
            provider=self.provider_id,
            duration_seconds=self.duration_seconds,
            status="completed",
            segments=self.segments,
        )
        return await service.create(payload)
