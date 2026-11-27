"use client";

import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { MicControls } from "@/components/studio/MicControls";
import { ProviderSelector } from "@/components/studio/ProviderSelector";
import { TranscriptStream } from "@/components/studio/TranscriptStream";
import { useRealtimeTranscription } from "@/hooks/useRealtimeTranscription";
import type { LanguageMode } from "@/types/stt";

interface LiveStudioProps {
  onSaved?: (transcriptionId: string) => void;
}

const QUICK_CHIPS: Array<{ label: string; mode: LanguageMode }> = [
  { label: "Auto Hinglish", mode: "auto" },
  { label: "Hindi", mode: "hi" },
  { label: "English", mode: "en" },
];

export function LiveStudio({ onSaved }: LiveStudioProps) {
  const stt = useRealtimeTranscription(onSaved);
  const [showSettings, setShowSettings] = useState(false);
  const isBusyOrRecording = stt.connectionState !== "idle" && stt.connectionState !== "error";

  return (
    <section className="relative w-full px-4 pb-12 pt-10 sm:px-8 sm:pt-14">
      {/* Full-width subtle frosted tile pattern behind hero */}
      <div className="frosted-tiles pointer-events-none absolute inset-x-0 top-0 mx-auto h-96 max-w-6xl" />

      <div className="relative z-10 mx-auto max-w-2xl">
        {/* Floating white studio card */}
        <div className="overflow-hidden rounded-[22px] border border-white/90 bg-white/95 shadow-[0_28px_72px_-18px_rgba(24,18,48,0.22)] backdrop-blur-xl">
          <TranscriptStream
            segments={stt.segments}
            interimText={stt.interimText}
            fullText={stt.fullText}
            isRecording={stt.connectionState === "recording"}
            providerId={stt.selectedProvider}
          />

          <MicControls
            connectionState={stt.connectionState}
            volumeLevel={stt.volumeLevel}
            elapsedSeconds={stt.elapsedSeconds}
            hasTranscript={stt.segments.length > 0}
            savedId={stt.savedId}
            showSettings={showSettings}
            onToggleSettings={() => setShowSettings((prev) => !prev)}
            onStart={() => void stt.startRecording()}
            onStop={() => void stt.stopRecording()}
            onClear={stt.clearTranscript}
            onManualSave={() => void stt.manualSave()}
          />

          {showSettings && (
            <ProviderSelector
              providers={stt.providers}
              selectedProvider={stt.selectedProvider}
              onProviderChange={stt.setSelectedProvider}
              languageMode={stt.languageMode}
              onLanguageChange={stt.setLanguageMode}
              sessionTitle={stt.sessionTitle}
              onTitleChange={stt.setSessionTitle}
              autoSave={stt.autoSave}
              onAutoSaveChange={stt.setAutoSave}
              disabled={isBusyOrRecording}
            />
          )}
        </div>

        {/* Quick capability chips directly under card */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {QUICK_CHIPS.map((chip) => {
            const active = stt.languageMode === chip.mode;
            return (
              <button
                key={chip.mode}
                type="button"
                disabled={isBusyOrRecording}
                onClick={() => stt.setLanguageMode(chip.mode)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium shadow-[0_2px_10px_rgba(0,0,0,0.06)] transition disabled:opacity-50 ${
                  active
                    ? "bg-[#111114] text-white"
                    : "border border-zinc-200/80 bg-white/95 text-zinc-700 hover:bg-white hover:text-zinc-950"
                }`}
              >
                <span>{chip.label}</span>
                <ArrowRight className="h-3 w-3 opacity-70" />
              </button>
            );
          })}

          <Link
            href="/history"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-zinc-700 shadow-[0_2px_10px_rgba(0,0,0,0.06)] transition hover:bg-white hover:text-zinc-950"
          >
            <span>CRUD History</span>
            <ArrowRight className="h-3 w-3 opacity-70" />
          </Link>
        </div>

        {stt.error && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 shadow-sm">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{stt.error}</span>
          </div>
        )}

        {stt.savedId && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Saved to PostgreSQL database.</span>
            </div>
            <Link
              href="/history"
              className="font-semibold text-emerald-700 underline hover:text-emerald-900"
            >
              Open in Dashboard
            </Link>
          </div>
        )}
      </div>

      {/* Editorial serif headline & dark pill CTA */}
      <div className="mx-auto mt-12 max-w-3xl text-center">
        <h1 className="font-editorial text-5xl leading-[1.04] tracking-[-0.025em] text-[#111114] sm:text-6xl">
          AI speech studio for <br className="hidden sm:inline" />
          multilingual teams
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-600">
          Stream real-time Hindi, English, and Hinglish voice over 16kHz WebSockets
          with pluggable Gemini Live &amp; open-source Whisper engines and full
          PostgreSQL CRUD.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isBusyOrRecording}
            onClick={() => void stt.startRecording()}
            className="rounded-full bg-[#111114] px-6 py-2.5 text-xs font-semibold text-white shadow-[0_12px_28px_-6px_rgba(17,17,20,0.45)] transition hover:bg-zinc-800 disabled:opacity-50"
          >
            {isBusyOrRecording ? "Session Active" : "Start speaking free"}
          </button>
        </div>

        <div
          id="capabilities"
          className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-zinc-500"
        >
          <span>Gemini Live 3.1</span>
          <span>•</span>
          <span>Faster-Whisper Open-Source</span>
          <span>•</span>
          <span>16kHz AudioWorklet</span>
          <span>•</span>
          <span>PostgreSQL + Alembic</span>
          <span>•</span>
          <span>TXT / JSON / SRT</span>
        </div>
      </div>
    </section>
  );
}
