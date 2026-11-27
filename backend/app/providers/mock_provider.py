import asyncio
import time
from collections.abc import AsyncIterator

from app.providers.base import BaseSTTProvider, BaseSTTSession, TranscriptChunk
from app.schemas.stt import ProviderInfo

_DEMO_UTTERANCES = [
    ("Namaste team,", "aaj hum apna real-time speech to text service test kar rahe hain.", "hi-en"),
    ("This application supports", "multilingual Hindi and English transcription seamlessly.", "en"),
    ("Sabhi records PostgreSQL", "database mein CRUD operations ke saath save hote hain.", "hi-en"),
]


class MockSTTSession(BaseSTTSession):
    """Deterministic multilingual streaming simulator for testing and offline demos."""

    def __init__(self, language_mode: str = "auto") -> None:
        self.language_mode = language_mode
        self._queue: asyncio.Queue[TranscriptChunk | None] = asyncio.Queue()
        self._bytes_received = 0
        self._step = 0
        self._started_at_ms = int(time.monotonic() * 1000)
        self._closed = False

    async def start(self) -> None:
        self._started_at_ms = int(time.monotonic() * 1000)

    async def send_audio(self, pcm_bytes: bytes) -> None:
        if self._closed or not pcm_bytes:
            return
        self._bytes_received += len(pcm_bytes)
        # Emit an interim + final pair roughly every ~16KB (~0.5s of 16kHz PCM)
        if self._bytes_received >= 16000:
            self._bytes_received = 0
            prefix, rest, lang = _DEMO_UTTERANCES[self._step % len(_DEMO_UTTERANCES)]
            self._step += 1
            now_ms = max(0, int(time.monotonic() * 1000) - self._started_at_ms)
            await self._queue.put(
                TranscriptChunk(
                    text=prefix,
                    is_final=False,
                    language=lang if self.language_mode == "auto" else self.language_mode,
                    start_ms=max(0, now_ms - 500),
                    end_ms=now_ms,
                )
            )
            await asyncio.sleep(0.05)
            await self._queue.put(
                TranscriptChunk(
                    text=f"{prefix} {rest}",
                    is_final=True,
                    language=lang if self.language_mode == "auto" else self.language_mode,
                    start_ms=max(0, now_ms - 500),
                    end_ms=now_ms + 300,
                    confidence=0.96,
                )
            )

    async def finish_audio(self) -> None:
        if not self._closed and self._bytes_received > 0:
            prefix, rest, lang = _DEMO_UTTERANCES[self._step % len(_DEMO_UTTERANCES)]
            now_ms = max(0, int(time.monotonic() * 1000) - self._started_at_ms)
            await self._queue.put(
                TranscriptChunk(
                    text=f"{prefix} {rest}",
                    is_final=True,
                    language=lang if self.language_mode == "auto" else self.language_mode,
                    start_ms=max(0, now_ms - 400),
                    end_ms=now_ms,
                    confidence=0.95,
                )
            )
            self._bytes_received = 0
        await self._queue.put(None)

    async def events(self) -> AsyncIterator[TranscriptChunk]:
        while True:
            item = await self._queue.get()
            if item is None:
                break
            yield item

    async def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        await self._queue.put(None)


class MockSTTProvider(BaseSTTProvider):
    """Offline demo/test provider emitting realistic Hinglish streaming events."""

    def info(self) -> ProviderInfo:
        return ProviderInfo(
            id="mock",
            name="Demo Simulator (Offline Hinglish)",
            kind="mock",
            description=(
                "Deterministic streaming simulator for local testing and demos without API keys."
            ),
            available=True,
            supports_streaming=True,
            supported_languages=["auto", "hi-en", "hi", "en"],
        )

    def create_session(self, language_mode: str = "auto") -> BaseSTTSession:
        return MockSTTSession(language_mode=language_mode)
