"use client";

import { Cpu, Globe } from "lucide-react";

import type { LanguageMode, STTProviderInfo } from "@/types/stt";

interface ProviderSelectorProps {
  providers: STTProviderInfo[];
  selectedProvider: string;
  onProviderChange: (id: string) => void;
  languageMode: LanguageMode;
  onLanguageChange: (mode: LanguageMode) => void;
  sessionTitle: string;
  onTitleChange: (title: string) => void;
  autoSave: boolean;
  onAutoSaveChange: (val: boolean) => void;
  disabled: boolean;
}

const LANGUAGE_OPTIONS: Array<{ value: LanguageMode; label: string }> = [
  { value: "auto", label: "Auto (Hindi + English)" },
  { value: "hi-en", label: "Hinglish Code-Switch" },
  { value: "hi", label: "Hindi Primary" },
  { value: "en", label: "English Primary" },
];

export function ProviderSelector({
  providers,
  selectedProvider,
  onProviderChange,
  languageMode,
  onLanguageChange,
  sessionTitle,
  onTitleChange,
  autoSave,
  onAutoSaveChange,
  disabled,
}: ProviderSelectorProps) {
  const activeMeta = providers.find((p) => p.id === selectedProvider);

  return (
    <div className="grid gap-3 border-t border-zinc-100 bg-zinc-50/80 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="space-y-1">
        <label className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
          <Cpu className="h-3.5 w-3.5 text-[#f94b1a]" />
          STT Engine
        </label>
        <select
          value={selectedProvider}
          onChange={(e) => onProviderChange(e.target.value)}
          disabled={disabled}
          className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 outline-none focus:border-[#f94b1a] disabled:opacity-50"
        >
          {providers.length === 0 ? (
            <option value="gemini_live">Gemini Live 3.1</option>
          ) : (
            providers.map((p) => (
              <option key={p.id} value={p.id} disabled={!p.available}>
                {p.name} {p.available ? "" : "(Unavailable)"}
              </option>
            ))
          )}
        </select>
        {activeMeta?.unavailable_reason && (
          <p className="text-[10px] text-amber-600">{activeMeta.unavailable_reason}</p>
        )}
      </div>

      <div className="space-y-1">
        <label className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
          <Globe className="h-3.5 w-3.5 text-violet-500" />
          Language Mode
        </label>
        <select
          value={languageMode}
          onChange={(e) => onLanguageChange(e.target.value as LanguageMode)}
          disabled={disabled}
          className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 outline-none focus:border-[#f94b1a] disabled:opacity-50"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-medium text-zinc-500">
          Session Title (optional)
        </label>
        <input
          type="text"
          value={sessionTitle}
          onChange={(e) => onTitleChange(e.target.value)}
          disabled={disabled}
          placeholder="e.g. Sprint Standup"
          className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-800 placeholder:text-zinc-400 outline-none focus:border-[#f94b1a] disabled:opacity-50"
        />
      </div>

      <div className="flex flex-col justify-end space-y-1">
        <span className="text-[11px] font-medium text-zinc-500">Persistence</span>
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700">
          <span>Auto-save DB</span>
          <input
            type="checkbox"
            checked={autoSave}
            onChange={(e) => onAutoSaveChange(e.target.checked)}
            disabled={disabled}
            className="h-3.5 w-3.5 accent-[#f94b1a]"
          />
        </label>
      </div>
    </div>
  );
}
