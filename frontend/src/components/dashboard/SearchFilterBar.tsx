"use client";

import { Plus, Search } from "lucide-react";

interface SearchFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  providerFilter: string;
  onProviderFilterChange: (val: string) => void;
  languageFilter: string;
  onLanguageFilterChange: (val: string) => void;
  onNewManualClick?: () => void;
}

export function SearchFilterBar({
  search,
  onSearchChange,
  providerFilter,
  onProviderFilterChange,
  languageFilter,
  onLanguageFilterChange,
  onNewManualClick,
}: SearchFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200/80 bg-white/90 p-3.5 shadow-[0_8px_30px_-12px_rgba(20,20,30,0.08)] backdrop-blur-md md:flex-row md:items-center md:justify-between">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search transcripts by title or content..."
          className="w-full rounded-full border border-zinc-200 bg-zinc-50/70 py-2 pl-10 pr-4 text-xs text-zinc-800 placeholder:text-zinc-400 outline-none focus:border-[#f94b1a] focus:bg-white"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={providerFilter}
          onChange={(e) => onProviderFilterChange(e.target.value)}
          className="rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 outline-none focus:border-[#f94b1a]"
        >
          <option value="">All Engines</option>
          <option value="gemini_live">Gemini Live</option>
          <option value="faster_whisper">Faster-Whisper</option>
          <option value="mock">Demo Simulator</option>
          <option value="manual">Manual</option>
        </select>

        <select
          value={languageFilter}
          onChange={(e) => onLanguageFilterChange(e.target.value)}
          className="rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 outline-none focus:border-[#f94b1a]"
        >
          <option value="">All Languages</option>
          <option value="auto">Auto (HI + EN)</option>
          <option value="hi-en">Hinglish</option>
          <option value="hi">Hindi</option>
          <option value="en">English</option>
        </select>

        {onNewManualClick && (
          <button
            type="button"
            onClick={onNewManualClick}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141418] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5 text-[#ff6d45]" />
            New Note
          </button>
        )}
      </div>
    </div>
  );
}

