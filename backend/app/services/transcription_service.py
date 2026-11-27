import uuid
from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.models.transcription import Transcription
from app.repositories.transcription_repo import TranscriptionRepository
from app.schemas.common import PaginatedResponse
from app.schemas.transcription import (
    TranscriptionCreate,
    TranscriptionListItem,
    TranscriptionOut,
    TranscriptionUpdate,
)


def derive_title(explicit_title: str | None, full_text: str) -> str:
    """Generate a clean fallback title from transcript text or UTC timestamp."""
    if explicit_title and explicit_title.strip():
        return explicit_title.strip()[:255]
    cleaned = " ".join(full_text.strip().split())
    if cleaned:
        words = cleaned.split(" ")[:8]
        snippet = " ".join(words)
        return f"{snippet}..." if len(cleaned.split(" ")) > 8 else snippet
    timestamp = datetime.now(UTC).strftime("%Y-%m-%d %H:%M UTC")
    return f"Voice Session ({timestamp})"


class TranscriptionService:
    """Business logic for creating, querying, editing, and deleting transcriptions."""

    def __init__(self, session: AsyncSession) -> None:
        self.repo = TranscriptionRepository(session)

    async def create(self, payload: TranscriptionCreate) -> TranscriptionOut:
        segment_dicts = [seg.model_dump() for seg in payload.segments]
        full_text = payload.full_text.strip()
        if not full_text and segment_dicts:
            full_text = " ".join(
                seg["text"].strip() for seg in segment_dicts if seg["text"].strip()
            )

        detected: list[str] = list(dict.fromkeys(payload.detected_languages))
        for seg in segment_dicts:
            lang = seg.get("language")
            if lang and lang not in detected:
                detected.append(lang)

        title = derive_title(payload.title, full_text)
        record = await self.repo.create(
            title=title,
            full_text=full_text,
            language_mode=payload.language_mode,
            detected_languages=detected,
            tags=list(dict.fromkeys(t.strip() for t in payload.tags if t.strip())),
            provider=payload.provider,
            duration_seconds=payload.duration_seconds,
            status=payload.status,
            segments=segment_dicts,
        )
        return TranscriptionOut.model_validate(record)

    async def get(self, transcription_id: uuid.UUID) -> TranscriptionOut:
        record = await self._require(transcription_id)
        return TranscriptionOut.model_validate(record)

    async def list(
        self,
        *,
        page: int = 1,
        page_size: int = 20,
        search: str | None = None,
        provider: str | None = None,
        language_mode: str | None = None,
        sort_order: str = "desc",
    ) -> PaginatedResponse[TranscriptionListItem]:
        rows, total, total_pages = await self.repo.list_paginated(
            page=page,
            page_size=page_size,
            search=search,
            provider=provider,
            language_mode=language_mode,
            sort_order=sort_order,
        )
        return PaginatedResponse[TranscriptionListItem](
            items=[TranscriptionListItem.model_validate(r) for r in rows],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    async def update(
        self, transcription_id: uuid.UUID, payload: TranscriptionUpdate
    ) -> TranscriptionOut:
        record = await self._require(transcription_id)
        updates = payload.model_dump(exclude_unset=True)
        if "title" in updates and updates["title"] is not None:
            updates["title"] = updates["title"].strip()
        if "tags" in updates and updates["tags"] is not None:
            updates["tags"] = list(dict.fromkeys(t.strip() for t in updates["tags"] if t.strip()))
        updated = await self.repo.update(record, updates)
        return TranscriptionOut.model_validate(updated)

    async def delete(self, transcription_id: uuid.UUID) -> None:
        record = await self._require(transcription_id)
        await self.repo.delete(record)

    async def _require(self, transcription_id: uuid.UUID) -> Transcription:
        record = await self.repo.get_by_id(transcription_id)
        if not record:
            raise NotFoundError("Transcription", str(transcription_id))
        return record
