"use client";

import { Clock, Edit3, Trash2 } from "lucide-react";

import {
  formatDuration,
  formatRelativeDate,
  languageLabel,
  providerLabel,
} from "@/lib/utils";
import type { Transcription } from "@/types/transcription";

interface TranscriptionCardProps {
  item: Transcription;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export function TranscriptionCard({
  item,
  onSelect,
  onDelete,
}: TranscriptionCardProps) {
  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-[0_8px_28px_-14px_rgba(24,24,40,0.08)] transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[0_16px_38px_-14px_rgba(24,24,40,0.14)]">
      <div>
        <div className="mb-2 flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelect(item.id)}
            className="line-clamp-1 text-left text-sm font-semibold text-zinc-900 hover:text-[#f24e1e]"
          >
            {item.title}
          </button>
          <div className="flex shrink-0 items-center gap-1 opacity-80 group-hover:opacity-100">
            <button
              type="button"
              onClick={() => onSelect(item.id)}
              title="View or Edit"
              className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              title="Delete"
              className="rounded-full p-1.5 text-zinc-500 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <p
          onClick={() => onSelect(item.id)}
          className="line-clamp-3 cursor-pointer text-xs leading-relaxed text-zinc-600"
        >
          {item.full_text || "(Empty transcript)"}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 text-[11px] text-zinc-500">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-700">
            {providerLabel(item.provider)}
          </span>
          <span className="rounded-full bg-orange-50 px-2.5 py-0.5 font-medium text-[#c93b12]">
            {languageLabel(item.language_mode)}
          </span>
          <span className="inline-flex items-center gap-1 text-zinc-600">
            <Clock className="h-3 w-3" />
            {formatDuration(item.duration_seconds)}
          </span>
        </div>
        <span>{formatRelativeDate(item.created_at)}</span>
      </div>
    </article>
  );
}
