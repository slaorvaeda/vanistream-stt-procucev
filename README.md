# VaniStream AI — Real-Time Multilingual Speech-to-Text

A production-structured, decoupled full-stack application for **real-time multilingual (Hindi + English / Hinglish) speech-to-text** streaming, backed by **FastAPI**, **Next.js**, and **PostgreSQL** with a full CRUD history dashboard.

---

## Architecture

```mermaid
flowchart LR
    Browser["Next.js Frontend\n(AudioWorklet 16kHz PCM + CRUD UI)"]
    WS["FastAPI WebSocket\n/api/v1/ws/transcribe"]
    REST["FastAPI REST API\n/api/v1/transcriptions"]
    Registry["STTProviderRegistry\n(Strategy Pattern)"]
    Gemini["Gemini Live 3.1\n(Cloud Bidirectional WS)"]
    Whisper["Faster-Whisper\n(Self-Hosted Open-Source)"]
    PG[("PostgreSQL\n(transcriptions + segments)")]

    Browser -- "WSS Binary PCM + Control" --> WS
    Browser -- "HTTPS REST CRUD + Export" --> REST
    WS --> Registry
    Registry --> Gemini
    Registry --> Whisper
    WS -- "Auto-save Session" --> PG
    REST --> PG
```

### Engineering Highlights
- **Decoupled Frontend & Backend:** Separate `frontend/` (Next.js App Router, TypeScript, Tailwind CSS) and `backend/` (FastAPI, SQLAlchemy 2.0 async, Alembic migrations).
- **True Low-Latency Audio Pipeline:** Uses a browser `AudioWorklet` (`public/worklets/pcm-processor.js`) to downsample native mic audio to **16 kHz mono 16-bit PCM** and stream frames over WebSockets (`100ms` chunks) alongside a live Canvas waveform meter.
- **Pluggable STT Provider Architecture (`BaseSTTProvider`):**
  - `gemini_live`: Bidirectional WebSocket streaming via `google-genai` (`gemini-3.1-flash-live-preview`) for native Hindi/English code-switching.
  - `faster_whisper`: Self-hosted open-source CTranslate2 Whisper engine with RMS silence gate + Silero VAD running off the event loop (`asyncio.to_thread`).
  - `mock`: Deterministic offline Hinglish simulator for automated tests and zero-key local demos.
- **Layered Backend:** `api/v1` (routers) → `services` (business logic & TXT/JSON/SRT export) → `repositories` (async SQLAlchemy data access) → `models` & `schemas`.
- **Full CRUD + Extras:** Create (live voice or manual note), Read/Search/Filter/Paginate, Update (title, text, tags), Delete, Export (`.txt`, `.json`, `.srt`), and optional browser **Text-to-Speech (TTS)** playback.

---

## Repository Structure

```text
.
├── backend/
│   ├── alembic/                  # Database migrations
│   ├── app/
│   │   ├── api/v1/               # REST & WebSocket endpoints
│   │   ├── core/                 # Config, async DB, exceptions, logging
│   │   ├── models/               # SQLAlchemy ORM models
│   │   ├── providers/            # Pluggable STT engines (Gemini Live, Faster-Whisper, Mock)
│   │   ├── repositories/         # Data access layer
│   │   ├── schemas/              # Pydantic v2 DTOs
│   │   └── services/             # Domain logic, session buffer, TXT/JSON/SRT export
│   └── tests/                    # Pytest suite (CRUD, providers, WebSocket streaming)
├── frontend/
│   ├── public/worklets/          # 16kHz PCM AudioWorkletProcessor
│   └── src/
│       ├── app/                  # Next.js App Router pages (/, /history)
│       ├── components/           # Segmented layout, studio, and dashboard components
│       ├── hooks/                # Audio capture, WS streaming, CRUD & health hooks
│       ├── lib/                  # Typed REST client, WS client, TTS helper
│       └── types/                # Shared TypeScript contracts
└── docker-compose.yml            # PostgreSQL + FastAPI + Next.js
```

---

## Local Development

### Option A: Docker Compose (Recommended)
```bash
# Optional: set GEMINI_API_KEY in your shell or .env
export GEMINI_API_KEY="your-google-ai-studio-key"
docker compose up --build
```
- Frontend: http://localhost:3000
- Backend Swagger Docs: http://localhost:8000/docs

To include self-hosted **Faster-Whisper** in the backend container:
```bash
INSTALL_OPENSOURCE=true DEFAULT_STT_PROVIDER=faster_whisper docker compose up --build
```

### Option B: Run Frontend & Backend Separately

#### 1. Backend (FastAPI)
```bash
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
# Update DATABASE_URL and GEMINI_API_KEY in .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Run backend tests:
```bash
cd backend
pytest -v
```

#### 2. Frontend (Next.js)
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

---

## Cloud Deployment Guide

1. **PostgreSQL:** Create a free database on **Neon** or **Supabase**. Copy the connection string (`backend` automatically converts `postgres://` / `postgresql://` to `postgresql+asyncpg://`).
2. **Backend (`backend/`):** Deploy on **Render** or **Railway** using `backend/Dockerfile`. Set `DATABASE_URL`, `GEMINI_API_KEY`, `DEFAULT_STT_PROVIDER=gemini_live`, and `CORS_ORIGINS=https://your-vercel-app.vercel.app`.
3. **Frontend (`frontend/`):** Deploy on **Vercel** (Root Directory: `frontend`) with `NEXT_PUBLIC_API_URL=https://your-backend.onrender.com` and `NEXT_PUBLIC_WS_URL=wss://your-backend.onrender.com`.
