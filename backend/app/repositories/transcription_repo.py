import math
import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.transcription import Transcription, TranscriptionSegment


class TranscriptionRepository:
    """Async repository encapsulating all database operations for transcriptions."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def create(
        self,
        *,
        title: str,
        full_text: str,
        language_mode: str,
        detected_languages: list[str],
        tags: list[str],
        provider: str,
        duration_seconds: float,
        status: str,
        segments: list[dict] | None = None,
    ) -> Transcription:
        transcription = Transcription(
            title=title,
            full_text=full_text,
            language_mode=language_mode,
            detected_languages=detected_languages,
            tags=tags,
            provider=provider,
            duration_seconds=duration_seconds,
            status=status,
        )
        if segments:
            for idx, seg in enumerate(segments):
                transcription.segments.append(
                    TranscriptionSegment(
                        sequence_index=seg.get("sequence_index", idx),
                        text=seg["text"],
                        language=seg.get("language"),
                        start_ms=seg.get("start_ms", 0),
                        end_ms=seg.get("end_ms", 0),
                        confidence=seg.get("confidence"),
                    )
                )

        self.session.add(transcription)
        await self.session.commit()
        await self.session.refresh(transcription)
        return transcription

    async def get_by_id(self, transcription_id: uuid.UUID) -> Transcription | None:
        stmt = select(Transcription).where(Transcription.id == transcription_id)
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()

    async def list_paginated(
        self,
        *,
        page: int = 1,
        page_size: int = 20,
        search: str | None = None,
        provider: str | None = None,
        language_mode: str | None = None,
        sort_order: str = "desc",
    ) -> tuple[list[Transcription], int, int]:
        filters = []
        if search:
            pattern = f"%{search.strip()}%"
            filters.append(
                or_(
                    Transcription.title.ilike(pattern),
                    Transcription.full_text.ilike(pattern),
                )
            )
        if provider:
            filters.append(Transcription.provider == provider)
        if language_mode:
            filters.append(Transcription.language_mode == language_mode)

        count_stmt = select(func.count(Transcription.id))
        if filters:
            count_stmt = count_stmt.where(*filters)
        total = int((await self.session.execute(count_stmt)).scalar_one() or 0)

        order_col = (
            Transcription.created_at.asc()
            if sort_order == "asc"
            else Transcription.created_at.desc()
        )
        offset = (page - 1) * page_size
        query_stmt = select(Transcription)
        if filters:
            query_stmt = query_stmt.where(*filters)
        query_stmt = query_stmt.order_by(order_col).offset(offset).limit(page_size)

        rows = list((await self.session.execute(query_stmt)).scalars().all())
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        return rows, total, total_pages

    async def update(self, transcription: Transcription, updates: dict) -> Transcription:
        for field, value in updates.items():
            if value is not None:
                setattr(transcription, field, value)
        await self.session.commit()
        await self.session.refresh(transcription)
        return transcription

    async def delete(self, transcription: Transcription) -> None:
        await self.session.delete(transcription)
        await self.session.commit()
