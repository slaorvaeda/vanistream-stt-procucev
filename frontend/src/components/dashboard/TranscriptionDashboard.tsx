"use client";

import { ChevronLeft, ChevronRight, FileText, Loader2 } from "lucide-react";
import { useState } from "react";

import { CreateNoteModal } from "@/components/dashboard/CreateNoteModal";
import { SearchFilterBar } from "@/components/dashboard/SearchFilterBar";
import { TranscriptionCard } from "@/components/dashboard/TranscriptionCard";
import { TranscriptionDetailModal } from "@/components/dashboard/TranscriptionDetailModal";
import { useTranscriptions } from "@/hooks/useTranscriptions";

interface TranscriptionDashboardProps {
  compact?: boolean;
}

export function TranscriptionDashboard({
  compact = false,
}: TranscriptionDashboardProps) {
  const {
    items,
    total,
    page,
    setPage,
    totalPages,
    search,
    setSearch,
    providerFilter,
    setProviderFilter,
    languageFilter,
    setLanguageFilter,
    loading,
    error,
    refresh,
    updateItem,
    deleteItem,
  } = useTranscriptions(compact ? 6 : 12);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <section className="space-y-4">
      {!compact && (
        <SearchFilterBar
          search={search}
          onSearchChange={setSearch}
          providerFilter={providerFilter}
          onProviderFilterChange={setProviderFilter}
          languageFilter={languageFilter}
          onLanguageFilterChange={setLanguageFilter}
          onNewManualClick={() => setCreateOpen(true)}
        />
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-zinc-200/80 bg-white/80 py-14 text-sm text-zinc-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#f94b1a]" />
          Loading transcriptions...
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white/70 py-14 text-center">
          <FileText className="mb-2 h-8 w-8 text-zinc-400" />
          <p className="text-sm font-medium text-zinc-800">No transcriptions yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Record a live session in the Studio or create a manual note.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <TranscriptionCard
              key={item.id}
              item={item}
              onSelect={setSelectedId}
              onDelete={(id) => void deleteItem(id)}
            />
          ))}
        </div>
      )}

      {!compact && totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-zinc-500">
          <span>
            Showing page {page} of {totalPages} ({total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-zinc-700 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-zinc-700 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <TranscriptionDetailModal
        transcriptionId={selectedId}
        onClose={() => setSelectedId(null)}
        onSave={updateItem}
        onDelete={deleteItem}
      />

      <CreateNoteModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => void refresh()}
      />
    </section>
  );
}

