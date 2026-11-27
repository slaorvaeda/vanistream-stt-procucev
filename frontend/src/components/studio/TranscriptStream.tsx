"use client";

import { Check, Copy, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";

import { isTTSSupported, speakText, stopSpeaking } from "@/lib/tts";
import { formatTimestampMs, languageLabel, providerLabel } from "@/lib/utils";
import type { LiveSegment } from "@/types/stt";

interface TranscriptStreamProps {
  segments: LiveSegment[];
  interimText: string;
  fullText: string;
  isRecording: boolean;
  providerId: string;
}

export function TranscriptStream({
  segments,
  interimText,
  fullText,
  isRecording,
  providerId,
}: TranscriptStreamProps) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [ttsReady, setTtsReady] = useState(false);

  useEffect(() => {
    setTtsReady(isTTSSupported());
  }, []);

  const handleCopy = async () => {
    if (!fullText) return;
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const ok = speakText(fullText, {
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    if (ok) setSpeaking(true);
  };

  return (
    <div className="px-5 pb-2 pt-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isRecording ? "animate-pulse bg-[#f24e1e]" : "bg-emerald-500"
              }`}
            />
            {providerLabel(providerId)}
          </span>
          {isRecording && (
            <span className="text-[11px] font-semibold text-[#f24e1e]">
              Live 16kHz PCM Stream
            </span>
          )}
        </div>

        {fullText && (
          <div className="flex items-center gap-1.5">
            {ttsReady && (
              <button
                type="button"
                onClick={handleSpeak}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50"
              >
                {speaking ? (
                  <VolumeX className="h-3 w-3 text-[#f24e1e]" />
                ) : (
                  <Volume2 className="h-3 w-3 text-zinc-600" />
                )}
                {speaking ? "Stop" : "Listen"}
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50"
            >
              {copied ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3 text-zinc-600" />
              )}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        )}
      </div>

      {segments.length === 0 && !interimText ? (
        <div className="min-h-[88px] py-1.5">
          <p className="text-[15px] leading-relaxed text-zinc-600">
            Speak naturally in Hindi, English, or mixed Hinglish — for example,{" "}
            <span className="font-medium text-zinc-800">
              &ldquo;Kal ka product demo 4 baje schedule karna hai&rdquo;
            </span>{" "}
            — and get live transcripts saved to PostgreSQL in moments.
          </p>
        </div>
      ) : (
        <div className="max-h-[240px] space-y-2.5 overflow-y-auto pr-1">
          {segments.map((seg) => (
            <div
              key={seg.id}
              className="rounded-xl border border-zinc-200/70 bg-zinc-50 px-3.5 py-2.5"
            >
              <div className="mb-1 flex items-center gap-2 text-[11px] text-zinc-500">
                <span className="font-mono">{formatTimestampMs(seg.start_ms)}</span>
                {seg.language && (
                  <span className="rounded-full bg-white px-2 py-0.5 font-medium text-zinc-700 ring-1 ring-zinc-200">
                    {languageLabel(seg.language)}
                  </span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-zinc-900">{seg.text}</p>
            </div>
          ))}

          {interimText && (
            <div className="rounded-xl border border-dashed border-[#f24e1e]/45 bg-orange-50/70 px-3.5 py-2.5">
              <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-[#f24e1e]">
                Transcribing...
              </span>
              <p className="text-sm italic leading-relaxed text-zinc-800">
                {interimText}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
