"use client";

import { Loader2, Mic, Plus, Save, SlidersHorizontal, Square, Trash2 } from "lucide-react";

import { AudioWaveform } from "@/components/studio/AudioWaveform";
import { formatDuration } from "@/lib/utils";
import type { WSConnectionState } from "@/types/stt";

interface MicControlsProps {
  connectionState: WSConnectionState;
  volumeLevel: number;
  elapsedSeconds: number;
  hasTranscript: boolean;
  savedId: string | null;
  showSettings: boolean;
  onToggleSettings: () => void;
  onStart: () => void;
  onStop: () => void;
  onClear: () => void;
  onManualSave: () => void;
}

export function MicControls({
  connectionState,
  volumeLevel,
  elapsedSeconds,
  hasTranscript,
  savedId,
  showSettings,
  onToggleSettings,
  onStart,
  onStop,
  onClear,
  onManualSave,
}: MicControlsProps) {
  const isRecording = connectionState === "recording";
  const isBusy = connectionState === "connecting" || connectionState === "stopping";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4 pt-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSettings}
          title="Configure STT Engine & Language"
          className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition ${
            showSettings
              ? "bg-[#111114] text-white"
              : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
          }`}
        >
          {showSettings ? (
            <SlidersHorizontal className="h-3.5 w-3.5" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">Settings</span>
        </button>

        <AudioWaveform volumeLevel={volumeLevel} active={isRecording} />

        <div className="flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-mono text-zinc-700">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isRecording ? "animate-pulse bg-[#f24e1e]" : "bg-zinc-400"
            }`}
          />
          <span>{formatDuration(elapsedSeconds)}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {hasTranscript && !savedId && !isRecording && (
          <button
            type="button"
            onClick={onManualSave}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>
        )}

        {hasTranscript && !isRecording && (
          <button
            type="button"
            onClick={onClear}
            title="Clear transcript"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}

        {!isRecording ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={onStart}
            aria-label="Start speaking"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#f24e1e] px-4 text-xs font-semibold text-white shadow-[0_8px_20px_-4px_rgba(242,78,30,0.55)] transition hover:bg-[#dc3f12] disabled:opacity-50"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
            <span>{connectionState === "connecting" ? "Connecting" : "Speak"}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop recording"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#111114] px-4 text-xs font-semibold text-white shadow-lg transition hover:bg-zinc-800"
          >
            <Square className="h-3.5 w-3.5 fill-current text-[#f24e1e]" />
            <span>Stop</span>
          </button>
        )}
      </div>
    </div>
  );
}
