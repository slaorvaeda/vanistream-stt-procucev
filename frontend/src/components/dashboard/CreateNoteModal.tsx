"use client";

import { Loader2, Plus, X } from "lucide-react";
import { useState } from "react";

import { apiClient } from "@/lib/api-client";

interface CreateNoteModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateNoteModal({ open, onClose, onCreated }: CreateNoteModalProps) {
  const [title, setTitle] = useState("");
  const [fullText, setFullText] = useState("");
  const [languageMode, setLanguageMode] = useState("auto");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullText.trim()) {
      setError("Transcript text is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await apiClient.createTranscription({
        title: title.trim() || undefined,
        full_text: fullText.trim(),
        language_mode: languageMode,
        provider: "manual",
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setTitle("");
      setFullText("");
      setTags("");
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create note");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-lg rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between border-b border-zinc-100 pb-3">
          <h3 className="font-editorial text-2xl text-zinc-900">New Transcript Note</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-zinc-400 hover:bg-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Optional (auto-generated if blank)"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-[#f94b1a] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Language Mode
            </label>
            <select
              value={languageMode}
              onChange={(e) => setLanguageMode(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-[#f94b1a] focus:bg-white"
            >
              <option value="auto">Auto (Hindi + English)</option>
              <option value="hi-en">Hinglish</option>
              <option value="hi">Hindi</option>
              <option value="en">English</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Transcript Text *
            </label>
            <textarea
              rows={5}
              required
              value={fullText}
              onChange={(e) => setFullText(e.target.value)}
              placeholder="Enter multilingual Hindi/English text..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 text-sm text-zinc-900 outline-none focus:border-[#f94b1a] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="meeting, action-items"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-[#f94b1a] focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#f94b1a] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#e53e10] disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            Create
          </button>
        </div>
      </form>
    </div>
  );
}

