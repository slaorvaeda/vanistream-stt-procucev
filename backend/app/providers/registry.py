
from app.core.config import Settings
from app.core.exceptions import ProviderUnavailableError
from app.providers.base import BaseSTTProvider
from app.providers.faster_whisper import FasterWhisperSTTProvider
from app.providers.gemini_live import GeminiLiveSTTProvider
from app.providers.mock_provider import MockSTTProvider
from app.schemas.stt import ProviderInfo


class STTProviderRegistry:
    """Central registry resolving pluggable STT providers by identifier."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._providers: dict[str, BaseSTTProvider] = {
            "gemini_live": GeminiLiveSTTProvider(settings),
            "faster_whisper": FasterWhisperSTTProvider(settings),
        }
        if settings.ENABLE_MOCK_PROVIDER:
            self._providers["mock"] = MockSTTProvider()

    def list_providers(self) -> list[ProviderInfo]:
        return [provider.info() for provider in self._providers.values()]

    def get(self, provider_id: str | None = None) -> BaseSTTProvider:
        target = provider_id or self.settings.DEFAULT_STT_PROVIDER
        provider = self._providers.get(target)
        if provider is None:
            raise ProviderUnavailableError(target, "Unknown or disabled provider")
        info = provider.info()
        if not info.available:
            raise ProviderUnavailableError(target, info.unavailable_reason or "Not configured")
        return provider
