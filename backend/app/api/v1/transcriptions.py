import uuid
from typing import Literal

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.common import PaginatedResponse
from app.schemas.transcription import (
    TranscriptionCreate,
    TranscriptionListItem,
    TranscriptionOut,
    TranscriptionUpdate,
)
from app.services.export_service import ExportFormat, ExportService
from app.services.transcription_service import TranscriptionService

router = APIRouter()


@router.post(
    "",
    response_model=TranscriptionOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a transcription record",
)
async def create_transcription(
    payload: TranscriptionCreate,
    db: AsyncSession = Depends(get_db),
) -> TranscriptionOut:
    return await TranscriptionService(db).create(payload)


@router.get(
    "",
    response_model=PaginatedResponse[TranscriptionListItem],
    summary="List transcriptions with search, filters, and pagination",
)
async def list_transcriptions(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    q: str | None = Query(default=None, description="Search in title or transcript text"),
    provider: str | None = Query(default=None, description="Filter by STT provider"),
    language_mode: str | None = Query(default=None, description="Filter by language mode"),
    sort: Literal["asc", "desc"] = Query(default="desc"),
    db: AsyncSession = Depends(get_db),
) -> PaginatedResponse[TranscriptionListItem]:
    return await TranscriptionService(db).list(
        page=page,
        page_size=page_size,
        search=q,
        provider=provider,
        language_mode=language_mode,
        sort_order=sort,
    )


@router.get(
    "/{transcription_id}",
    response_model=TranscriptionOut,
    summary="Get a single transcription with segments",
)
async def get_transcription(
    transcription_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> TranscriptionOut:
    return await TranscriptionService(db).get(transcription_id)


@router.patch(
    "/{transcription_id}",
    response_model=TranscriptionOut,
    summary="Update transcription title, text, tags, or status",
)
async def update_transcription(
    transcription_id: uuid.UUID,
    payload: TranscriptionUpdate,
    db: AsyncSession = Depends(get_db),
) -> TranscriptionOut:
    return await TranscriptionService(db).update(transcription_id, payload)


@router.delete(
    "/{transcription_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a transcription",
)
async def delete_transcription(
    transcription_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> Response:
    await TranscriptionService(db).delete(transcription_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/{transcription_id}/export",
    summary="Export a transcription as txt, json, or srt",
)
async def export_transcription(
    transcription_id: uuid.UUID,
    format: ExportFormat = Query(default="txt"),
    db: AsyncSession = Depends(get_db),
) -> Response:
    record = await TranscriptionService(db).get(transcription_id)
    content, media_type, ext = ExportService.export(record, format)
    filename = f"transcription-{str(record.id)[:8]}.{ext}"
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
