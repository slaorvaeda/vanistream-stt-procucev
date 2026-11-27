import asyncio
import time
from collections.abc import AsyncIterator

from app.core.config import Settings
from app.core.exceptions import ProviderUnavailableError
from app.core.logging import get_logger
from app.providers.base import BaseSTTProvider, BaseSTTSession, TranscriptChunk
from app.schemas.stt import ProviderInfo

logger = get_logger(__name__)


def _language_hint_instruction(language_mode: str) -> str:
    if language_mode == "hi":
        return (
            "The speaker is speaking Hindi (or Hinglish). Transcribe accurately, "
            "stay silent, and do not generate conversational replies."
        )
    if language_mode == "en":
        return (
            "The speaker is speaking English. Transcribe accurately, "
            "stay silent, and do not generate conversational replies."
        )
    return (
        "The speaker may switch freely between Hindi and English (Hinglish). "
        "Listen passively without generating conversational replies."
    )


class GeminiLiveSTTSession(BaseSTTSession):
    """Real-time bidirectional session backed by Gemini Live API."""

    def __init__(self, settings: Settings, language_mode: str = "auto") -> None:
        self.settings = settings
        self.language_mode = language_mode
        self._queue: asyncio.Queue[TranscriptChunk | Exception | None] = asyncio.Queue()
        self._session_cm = None
        self._session = None
        self._recv_task: asyncio.Task | None = None
        self._started_at_ms = int(time.monotonic() * 1000)
        self._closed = False

    async def start(self) -> None:
        if not self.settings.GEMINI_API_KEY:
            raise ProviderUnavailableError("gemini_live", "GEMINI_API_KEY is not configured")

        try:
            from google import genai
            from google.genai import types
        except ImportError as exc:
            raise ProviderUnavailableError(
                "gemini_live", f"google-genai SDK missing: {exc}"
            ) from exc

        self._types = types
        client = genai.Client(
            api_key=self.settings.GEMINI_API_KEY,
            http_options={"api_version": "v1beta"},
        )

        config = types.LiveConnectConfig(
            response_modalities=["AUDIO"],
            system_instruction=types.Content(
                parts=[types.Part(text=_language_hint_instruction(self.language_mode))]
            ),
            input_audio_transcription=types.AudioTranscriptionConfig(),
        )

        self._session_cm = client.aio.live.connect(
            model=self.settings.GEMINI_LIVE_MODEL,
            config=config,
        )
        self._session = await self._session_cm.__aenter__()
        self._started_at_ms = int(time.monotonic() * 1000)
        self._recv_task = asyncio.create_task(self._receive_loop())

    async def _receive_loop(self) -> None:
        assert self._session is not None
        pending_parts: list[str] = []
        pending_start_ms: int | None = None
        detected_lang: str | None = None

        async def flush_pending(end_ms: int) -> None:
            nonlocal pending_parts, pending_start_ms, detected_lang
            joined = "".join(pending_parts).strip()
            if joined:
                await self._queue.put(
                    TranscriptChunk(
                        text=joined,
                        is_final=True,
                        language=detected_lang or self.language_mode,
                        start_ms=pending_start_ms if pending_start_ms is not None else end_ms,
                        end_ms=end_ms,
                    )
                )
            pending_parts = []
            pending_start_ms = None
            detected_lang = None

        try:
            while not self._closed:
                received_any = False
                async for message in self._session.receive():
                    received_any = True
                    server_content = getattr(message, "server_content", None)
                    if not server_content:
                        continue

                    now_ms = max(0, int(time.monotonic() * 1000) - self._started_at_ms)

                    interim = getattr(server_content, "interim_input_transcription", None)
                    if interim and getattr(interim, "text", None):
                        lang = getattr(interim, "language_code", None) or self.language_mode
                        await self._queue.put(
                            TranscriptChunk(
                                text=interim.text,
                                is_final=False,
                                language=lang,
                                start_ms=max(0, now_ms - 500),
                                end_ms=now_ms,
                            )
                        )

                    final_tx = getattr(server_content, "input_transcription", None)
                    if final_tx:
                        tx_text = getattr(final_tx, "text", None) or ""
                        tx_lang = getattr(final_tx, "language_code", None)
                        if tx_lang:
                            detected_lang = tx_lang
                        if tx_text:
                            if pending_start_ms is None:
                                pending_start_ms = now_ms
                            current_joined = "".join(pending_parts)
                            if tx_text != current_joined:
                                pending_parts.append(tx_text)
                            if not getattr(final_tx, "finished", False):
                                await self._queue.put(
                                    TranscriptChunk(
                                        text="".join(pending_parts).strip(),
                                        is_final=False,
                                        language=detected_lang or self.language_mode,
                                        start_ms=pending_start_ms,
                                        end_ms=now_ms,
                                    )
                                )

                        if getattr(final_tx, "finished", False):
                            await flush_pending(now_ms)

                    if (
                        getattr(server_content, "turn_complete", False)
                        or getattr(server_content, "generation_complete", False)
                    ) and pending_parts:
                        await flush_pending(now_ms)

                if not received_any:
                    break
        except asyncio.CancelledError:
            pass
        except Exception as exc:
            logger.exception("Gemini Live receive loop failed")
            await self._queue.put(exc)
        finally:
            if pending_parts:
                end_ms = max(0, int(time.monotonic() * 1000) - self._started_at_ms)
                await flush_pending(end_ms)
            await self._queue.put(None)

    async def send_audio(self, pcm_bytes: bytes) -> None:
        if self._closed or not self._session or not pcm_bytes:
            return
        await self._session.send_realtime_input(
            audio=self._types.Blob(data=pcm_bytes, mime_type="audio/pcm;rate=16000")
        )

    async def finish_audio(self) -> None:
        if self._closed or not self._session:
            return
        try:
            await self._session.send_realtime_input(audio_stream_end=True)
            await asyncio.sleep(0.4)
        except Exception:
            logger.debug("Ignoring error while flushing Gemini Live audio stream", exc_info=True)

    async def events(self) -> AsyncIterator[TranscriptChunk]:
        while True:
            item = await self._queue.get()
            if item is None:
                break
            if isinstance(item, Exception):
                raise item
            yield item

    async def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        if self._recv_task and not self._recv_task.done():
            self._recv_task.cancel()
            try:
                await self._recv_task
            except asyncio.CancelledError:
                pass
        if self._session_cm is not None:
            try:
                await self._session_cm.__aexit__(None, None, None)
            except Exception:
                logger.debug("Error closing Gemini Live session", exc_info=True)
        await self._queue.put(None)


class GeminiLiveSTTProvider(BaseSTTProvider):
    """Gemini Live API provider supporting real-time multilingual Hinglish streaming."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def info(self) -> ProviderInfo:
        has_key = bool(self.settings.GEMINI_API_KEY.strip())
        return ProviderInfo(
            id="gemini_live",
            name="Gemini Live 3.1 (Cloud Streaming)",
            kind="cloud_api",
            description=(
                "Low-latency bidirectional streaming with native Hindi + English "
                "(Hinglish) code-switching support."
            ),
            available=has_key,
            unavailable_reason=None if has_key else "Set GEMINI_API_KEY in backend .env",
            supports_streaming=True,
            supported_languages=["auto", "hi-en", "hi", "en"],
        )

    def create_session(self, language_mode: str = "auto") -> BaseSTTSession:
        return GeminiLiveSTTSession(self.settings, language_mode=language_mode)
