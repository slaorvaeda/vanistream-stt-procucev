from fastapi import APIRouter

from app.api.v1 import health, providers, transcriptions, ws_transcribe

api_router = APIRouter()
api_router.include_router(health.router, tags=["Health"])
api_router.include_router(providers.router, prefix="/providers", tags=["STT Providers"])
api_router.include_router(
    transcriptions.router, prefix="/transcriptions", tags=["Transcriptions"]
)
api_router.include_router(ws_transcribe.router, tags=["Real-Time Transcription"])
