"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

import { useBackendHealth } from "@/hooks/useBackendHealth";

export function BackendStatusBanner() {
  const { state, refreshHealth } = useBackendHealth();

  if (state === "online") return null;

  return (
    <div className="relative z-20 mx-auto mt-3 max-w-3xl px-4">
      <div
        className={`flex items-center justify-between gap-3 rounded-full border px-4 py-2 text-xs backdrop-blur-md ${
          state === "checking"
            ? "border-amber-300/70 bg-amber-50/85 text-amber-900"
            : "border-rose-300/70 bg-rose-50/90 text-rose-900"
        }`}
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>
            {state === "checking"
              ? "Waking FastAPI backend & PostgreSQL..."
              : "Backend unreachable. Start FastAPI or check NEXT_PUBLIC_API_URL."}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void refreshHealth()}
          className="inline-flex items-center gap-1 rounded-full border border-current/25 bg-white/70 px-2.5 py-0.5 text-[11px] font-medium hover:bg-white"
        >
          <RefreshCw className="h-3 w-3" />
          Retry
        </button>
      </div>
    </div>
  );
}
