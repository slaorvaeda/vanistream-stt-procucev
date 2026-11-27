
from fastapi import APIRouter, Request

from app.core.config import get_settings
from app.providers.registry import STTProviderRegistry
from app.schemas.stt import ProviderInfo

router = APIRouter()


@router.get("", response_model=list[ProviderInfo], summary="List available STT providers")
async def list_providers(request: Request) -> list[ProviderInfo]:
    registry: STTProviderRegistry = getattr(
        request.app.state, "provider_registry", STTProviderRegistry(get_settings())
    )
    return registry.list_providers()
