"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { TranscriptionDashboard } from "@/components/dashboard/TranscriptionDashboard";
import { LiveStudio } from "@/components/studio/LiveStudio";

export default function HomePage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="w-full pb-16">
      <LiveStudio onSaved={() => setRefreshKey((k) => k + 1)} />

      <section
        id="recent"
        className="mx-auto mt-4 w-full max-w-7xl space-y-5 border-t border-zinc-200/80 px-4 pt-10 sm:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-editorial text-3xl text-[#111114] sm:text-4xl">
              Recent transcriptions
            </h2>
            <p className="mt-1 text-xs text-zinc-600">
              Stored in PostgreSQL with inline editing, export, and TTS playback.
            </p>
          </div>
          <Link
            href="/history"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-xs font-medium text-zinc-800 shadow-sm hover:bg-zinc-50"
          >
            Open Full Dashboard
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <TranscriptionDashboard key={refreshKey} compact />
      </section>
    </div>
  );
}
