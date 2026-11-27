"use client";

import { Download, Loader2, Save, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useState } from "react";

import { apiClient } from "@/lib/api-client";
import { isTTSSupported, speakText, stopSpeaking } from "@/lib/tts";
import {
  formatDuration,
  formatRelativeDate,
  formatTimestampMs,
  languageLabel,
  providerLabel,
} from "@/lib/utils";
import type {
  ExportFormat,
  Transcription,
  UpdateTranscriptionPayload,
} from "@/types/transcription";

interface TranscriptionDetailModalProps {
  transcriptionId: string | null;
  onClose: () => void;
  onSave: (id: string, payload: UpdateTranscriptionPayload) => Promise<Transcription>;
  onDelete: (id: string) => Promise<void>;
}

export function TranscriptionDetailModal({
  transcriptionId,
  onClose,
  onSave,
  onDelete,
}: TranscriptionDetailModalProps) {
  const [detail, setDetail] = useState<Transcription | null>(null);
  const [title, setTitle] = useState("");
  const [fullText, setFullText] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [ttsReady, setTtsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTtsReady(isTTSSupported());
  }, []);

  useEffect(() => {
    if (!transcriptionId) {
      setDetail(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    setConfirmDelete(false);

    apiClient
      .getTranscription(transcriptionId)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        setTitle(res.title);
        setFullText(res.full_text);
        setTagsInput(res.tags.join(", "));
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load details");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      stopSpeaking();
    };
  }, [transcriptionId]);

  if (!transcriptionId) return null;

  const handleSave = async () => {
    if (!detail) return;
    setSaving(true);
    setError(null);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const updated = await onSave(detail.id, {
        title: title.trim() || detail.title,
        full_text: fullText,
        tags,
      });
      setDetail(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update transcription");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      await onDelete(detail.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete transcription");
      setSaving(false);
    }
  };

  const handleToggleTTS = () => {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
          <h3 className="font-editorial text-2xl text-zinc-900">
            Transcript Editor
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-sm text-zinc-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#f94b1a]" />
              Loading transcription...
            </div>
          ) : detail ? (
            <>
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-700">
                  {providerLabel(detail.provider)}
                </span>
                <span className="rounded-full bg-orange-50 px-2.5 py-0.5 font-medium text-[#d94318]">
                  {languageLabel(detail.language_mode)}
                </span>
                <span>Duration: {formatDuration(detail.duration_seconds)}</span>
                <span>•</span>
                <span>{formatRelativeDate(detail.created_at)}</span>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-500">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-[#f94b1a] focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-500">
                    Transcript Text
                  </label>
                  {ttsReady && (
                    <button
                      type="button"
                      onClick={handleToggleTTS}
                      className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-0.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                      {speaking ? (
                        <VolumeX className="h-3.5 w-3.5 text-[#f94b1a]" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 text-zinc-500" />
                      )}
                      {speaking ? "Stop TTS" : "Read Aloud"}
                    </button>
                  )}
                </div>
                <textarea
                  rows={6}
                  value={fullText}
                  onChange={(e) => setFullText(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 text-sm leading-relaxed text-zinc-900 outline-none focus:border-[#f94b1a] focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-500">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="standup, hinglish, notes"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-[#f94b1a] focus:bg-white"
                />
              </div>

              {detail.segments && detail.segments.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Timestamped Segments ({detail.segments.length})
                  </h4>
                  <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                    {detail.segments.map((seg) => (
                      <div key={seg.id} className="flex gap-2.5 text-xs">
                        <span className="shrink-0 font-mono text-zinc-400">
                          {formatTimestampMs(seg.start_ms)}
                        </span>
                        <span className="text-zinc-800">{seg.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-rose-600">{error || "Unable to load record."}</p>
          )}
        </div>

        {detail && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50/60 px-6 py-4">
            <div className="flex items-center gap-1.5">
              {(["txt", "json", "srt"] as ExportFormat[]).map((fmt) => (
                <a
                  key={fmt}
                  href={apiClient.getExportUrl(detail.id, fmt)}
                  download
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  <Download className="h-3 w-3" />
                  {fmt.toUpperCase()}
                </a>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {confirmDelete ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDelete()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Confirm Delete
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#141418] px-5 py-2 text-xs font-semibold text-white shadow-md hover:bg-zinc-800 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5 text-[#ff6d45]" />
                )}
                Save Changes
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
