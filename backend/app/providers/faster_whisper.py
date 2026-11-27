import asyncio
import importlib.util
import math
import struct
import time
from collections.abc import AsyncIterator

from app.core.config import Settings
from app.core.exceptions import ProviderUnavailableError
from app.core.logging import get_logger
from app.providers.base import BaseSTTProvider, BaseSTTSession, TranscriptChunk
from app.schemas.stt import ProviderInfo

logger = get_logger(__name__)

_MODEL_CACHE: dict[tuple[str, str, str], object] = {}


def _get_whisper_model(model_size: str, device: str, compute_type: str):
    key = (model_size, device, compute_type)
    if key not in _MODEL_CACHE:
        from faster_whisper import WhisperModel

        logger.info("Loading faster-whisper model=%s device=%s compute=%s", *key)
        _MODEL_CACHE[key] = WhisperModel(model_size, device=device, compute_type=compute_type)
    return _MODEL_CACHE[key]


def _pcm16_rms(pcm_bytes: bytes) -> float:
    sample_count = len(pcm_bytes) // 2
    if sample_count == 0:
        return 0.0
    samples = struct.unpack(f"<{sample_count}h", pcm_bytes[: sample_count * 2])
    mean_sq = sum(s * s for s in samples) / sample_count
    return math.sqrt(mean_sq) / 32768.0


def _pcm16_to_float32_array(pcm_bytes: bytes):
    import numpy as np

    return np.frombuffer(pcm_bytes, dtype=np.int16).astype(np.float32) / 32768.0


class FasterWhisperSTTSession(BaseSTTSession):
    """Self-hosted open-source sliding-window streaming session using faster-whisper."""

    SAMPLE_RATE = 16000
    BYTES_PER_SECOND = SAMPLE_RATE * 2  # 16-bit mono
    SILENCE_RMS_THRESHOLD = 0.006

    def __init__(self, settings: Settings, language_mode: str = "auto") -> None:
        self.settings = settings
        self.language_mode = language_mode
        self._buffer = bytearray()
        self._work_queue: asyncio.Queue[bytes | None] = asyncio.Queue()
        self._event_queue: asyncio.Queue[TranscriptChunk | Exception | None] = asyncio.Queue()
        self._model = None
        self._worker_task: asyncio.Task | None = None
        self._started_at_ms = int(time.monotonic() * 1000)
        self._closed = False
        self._chunk_bytes = int(self.BYTES_PER_SECOND * settings.WHISPER_CHUNK_SECONDS)

    async def start(self) -> None:
        if importlib.util.find_spec("faster_whisper") is None:
            raise ProviderUnavailableError(
                "faster_whisper",
                "Install optional open-source deps (requirements-opensource.txt)",
            )
        self._model = await asyncio.to_thread(
            _get_whisper_model,
            self.settings.WHISPER_MODEL_SIZE,
            self.settings.WHISPER_DEVICE,
            self.settings.WHISPER_COMPUTE_TYPE,
        )
        self._started_at_ms = int(time.monotonic() * 1000)
        self._worker_task = asyncio.create_task(self._inference_worker())

    def _transcribe_sync(self, pcm_bytes: bytes) -> tuple[str, str | None]:
        assert self._model is not None
        audio = _pcm16_to_float32_array(pcm_bytes)
        lang_arg = None if self.language_mode in ("auto", "hi-en") else self.language_mode
        initial_prompt = (
            "Transcribe naturally in Hindi, English, or Hinglish code-switching."
            if self.language_mode in ("auto", "hi-en")
            else None
        )
        segments, info = self._model.transcribe(
            audio,
            language=lang_arg,
            task="transcribe",
            vad_filter=True,
            initial_prompt=initial_prompt,
        )
        texts: list[str] = [seg.text.strip() for seg in segments if seg.text.strip()]
        return " ".join(texts).strip(), getattr(info, "language", None)

    async def _inference_worker(self) -> None:
        try:
            while True:
                chunk = await self._work_queue.get()
                if chunk is None:
                    break
                if len(chunk) < self.BYTES_PER_SECOND // 3:
                    continue
                if _pcm16_rms(chunk) < self.SILENCE_RMS_THRESHOLD:
                    continue

                now_ms = max(0, int(time.monotonic() * 1000) - self._started_at_ms)
                dur_ms = int((len(chunk) / self.BYTES_PER_SECOND) * 1000)
                text, detected_lang = await asyncio.to_thread(self._transcribe_sync, chunk)
                if text:
                    await self._event_queue.put(
                        TranscriptChunk(
                            text=text,
                            is_final=True,
                            language=detected_lang or self.language_mode,
                            start_ms=max(0, now_ms - dur_ms),
                            end_ms=now_ms,
                        )
                    )
        except asyncio.CancelledError:
            pass
        except Exception as exc:
            logger.exception("FasterWhisper transcription error")
            await self._event_queue.put(exc)
        finally:
            await self._event_queue.put(None)

    async def send_audio(self, pcm_bytes: bytes) -> None:
        if self._closed or not pcm_bytes:
            return
        self._buffer.extend(pcm_bytes)
        if len(self._buffer) >= self._chunk_bytes:
            chunk = bytes(self._buffer)
            self._buffer.clear()
            await self._work_queue.put(chunk)

    async def finish_audio(self) -> None:
        if self._closed:
            return
        if self._buffer:
            chunk = bytes(self._buffer)
            self._buffer.clear()
            await self._work_queue.put(chunk)
        await self._work_queue.put(None)
        if self._worker_task:
            await self._worker_task

    async def events(self) -> AsyncIterator[TranscriptChunk]:
        while True:
            item = await self._event_queue.get()
            if item is None:
                break
            if isinstance(item, Exception):
                raise item
            yield item

    async def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        self._buffer.clear()
        if self._worker_task and not self._worker_task.done():
            self._worker_task.cancel()
            try:
                await self._worker_task
            except asyncio.CancelledError:
                pass
        await self._event_queue.put(None)


class FasterWhisperSTTProvider(BaseSTTProvider):
    """Self-deployed open-source STT provider backed by faster-whisper (CTranslate2)."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def info(self) -> ProviderInfo:
        has_pkg = (
            importlib.util.find_spec("faster_whisper") is not None
            and importlib.util.find_spec("numpy") is not None
        )
        return ProviderInfo(
            id="faster_whisper",
            name=f"Faster-Whisper ({self.settings.WHISPER_MODEL_SIZE}, Open-Source)",
            kind="self_hosted_opensource",
            description=(
                "Self-hosted open-source CTranslate2 Whisper engine with energy/Silero VAD "
                "for offline/private multilingual transcription."
            ),
            available=has_pkg,
            unavailable_reason=(
                None
                if has_pkg
                else "Install faster-whisper & numpy (see backend/requirements-opensource.txt)"
            ),
            supports_streaming=True,
            supported_languages=["auto", "hi-en", "hi", "en"],
        )

    def create_session(self, language_mode: str = "auto") -> BaseSTTSession:
        return FasterWhisperSTTSession(self.settings, language_mode=language_mode)
