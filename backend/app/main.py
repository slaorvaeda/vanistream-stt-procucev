from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import api_router
from app.core.config import Settings, get_settings
from app.core.database import AsyncSessionLocal, engine
from app.core.exceptions import register_exception_handlers
from app.core.logging import get_logger, setup_logging
from app.providers.registry import STTProviderRegistry

logger = get_logger(__name__)


def create_app(custom_settings: Settings | None = None) -> FastAPI:
    """Application factory creating a configured FastAPI instance."""
    settings = custom_settings or get_settings()
    setup_logging(debug=settings.DEBUG)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.settings = settings
        if not hasattr(app.state, "provider_registry"):
            app.state.provider_registry = STTProviderRegistry(settings)
        if not hasattr(app.state, "session_maker"):
            app.state.session_maker = AsyncSessionLocal
        logger.info(
            "Started %s (env=%s, default_provider=%s)",
            settings.APP_NAME,
            settings.APP_ENV,
            settings.DEFAULT_STT_PROVIDER,
        )
        yield
        await engine.dispose()
        logger.info("Shutdown complete")

    app = FastAPI(
        title=settings.APP_NAME,
        version="0.1.0",
        description=(
            "Real-time multilingual Speech-to-Text API supporting Gemini Live, "
            "self-hosted Faster-Whisper, WebSocket streaming, and PostgreSQL CRUD."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list or ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)
    return app


app = create_app()
