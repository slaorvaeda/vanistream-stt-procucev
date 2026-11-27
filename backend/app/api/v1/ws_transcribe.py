import asyncio
import json

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from app.core.config import get_settings
from app.core.database import AsyncSessionLocal
from app.core.exceptions import ProviderUnavailableError
from app.core.logging import get_logger
from app.providers.registry import STTProviderRegistry
from app.schemas.stt import WSControlMessage, WSTranscriptEvent
from app.services.stt_session_service import STTSessionBuffer

logger = get_logger(__name__)
router = APIRouter()


async def _send_event(websocket: WebSocket, event: WSTranscriptEvent) -> None:
    await websocket.send_text(event.model_dump_json(exclude_none=True))


@router.websocket("/ws/transcribe")
async def websocket_transcribe(
    websocket: WebSocket,
    provider: str | None = Query(default=None),
    language_mode: str = Query(default="auto"),
    auto_save: bool = Query(default=True),
    title: str | None = Query(default=None),
) -> None:
    """Bidirectional WebSocket endpoint for real-time 16kHz PCM audio transcription."""
    await websocket.accept()

    settings = getattr(websocket.app.state, "settings", None) or get_settings()
    registry: STTProviderRegistry = getattr(
        websocket.app.state, "provider_registry", STTProviderRegistry(settings)
    )
    session_maker = getattr(websocket.app.state, "session_maker", AsyncSessionLocal)

    selected_provider_id = provider or settings.DEFAULT_STT_PROVIDER
    try:
        stt_provider = registry.get(selected_provider_id)
    except ProviderUnavailableError as exc:
        await _send_event(websocket, WSTranscriptEvent(type="error", message=exc.message))
        await websocket.close(code=1008)
        return

    stt_session = stt_provider.create_session(language_mode=language_mode)
    buffer = STTSessionBuffer(
        provider_id=selected_provider_id,
        language_mode=language_mode,
        title=title,
    )

    try:
        await stt_session.start()
        await _send_event(
            websocket,
            WSTranscriptEvent(
                type="ready",
                provider=selected_provider_id,
                language=language_mode,
            ),
        )
    except Exception as exc:
        logger.exception("Failed to initialize STT session")
        await _send_event(websocket, WSTranscriptEvent(type="error", message=str(exc)))
        await stt_session.close()
        await websocket.close(code=1011)
        return

    should_auto_save = auto_save

    async def forward_events() -> None:
        try:
            async for chunk in stt_session.events():
                if chunk.is_final:
                    buffer.add_final_chunk(
                        text=chunk.text,
                        language=chunk.language,
                        start_ms=chunk.start_ms,
                        end_ms=chunk.end_ms,
                        confidence=chunk.confidence,
                    )
                await _send_event(
                    websocket,
                    WSTranscriptEvent(
                        type="final" if chunk.is_final else "interim",
                        text=chunk.text,
                        language=chunk.language,
                        start_ms=chunk.start_ms,
                        end_ms=chunk.end_ms,
                        provider=selected_provider_id,
                    ),
                )
        except asyncio.CancelledError:
            pass
        except Exception as exc:
            logger.exception("Error forwarding STT events")
            await _send_event(websocket, WSTranscriptEvent(type="error", message=str(exc)))

    forward_task = asyncio.create_task(forward_events())

    try:
        while True:
            message = await websocket.receive()
            msg_type = message.get("type")
            if msg_type == "websocket.disconnect":
                break

            if message.get("bytes") is not None:
                await stt_session.send_audio(message["bytes"])
            elif message.get("text") is not None:
                try:
                    ctrl = WSControlMessage.model_validate(json.loads(message["text"]))
                except Exception:
                    await _send_event(
                        websocket,
                        WSTranscriptEvent(type="error", message="Invalid control payload"),
                    )
                    continue

                if ctrl.action == "ping":
                    await _send_event(websocket, WSTranscriptEvent(type="pong"))
                elif ctrl.action == "start":
                    if ctrl.title:
                        buffer.title = ctrl.title
                    if ctrl.tags:
                        buffer.tags = ctrl.tags
                    should_auto_save = ctrl.auto_save
                elif ctrl.action == "stop":
                    if ctrl.title:
                        buffer.title = ctrl.title
                    if ctrl.tags:
                        buffer.tags = ctrl.tags
                    should_auto_save = ctrl.auto_save
                    break
    except WebSocketDisconnect:
        logger.info("Client disconnected from /ws/transcribe")
    finally:
        await stt_session.finish_audio()
        try:
            await asyncio.wait_for(forward_task, timeout=5.0)
        except TimeoutError:
            forward_task.cancel()
        except Exception:
            pass

        await stt_session.close()

        if should_auto_save and buffer.full_text:
            try:
                async with session_maker() as db:
                    saved = await buffer.persist(db)
                if saved:
                    await _send_event(
                        websocket,
                        WSTranscriptEvent(
                            type="saved",
                            transcription_id=str(saved.id),
                            text=saved.full_text,
                        ),
                    )
            except Exception as exc:
                logger.exception("Failed to auto-save transcription")
                try:
                    await _send_event(
                        websocket,
                        WSTranscriptEvent(type="error", message=f"Save failed: {exc}"),
                    )
                except Exception:
                    pass

        try:
            await _send_event(websocket, WSTranscriptEvent(type="closed"))
            await websocket.close()
        except Exception:
            pass
