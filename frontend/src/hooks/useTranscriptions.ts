"use client";

import { useCallback, useEffect, useState } from "react";

import { apiClient } from "@/lib/api-client";
import type { Transcription, UpdateTranscriptionPayload } from "@/types/transcription";

export function useTranscriptions(initialPageSize = 12) {
  const [items, setItems] = useState<Transcription[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listTranscriptions({
        page,
        page_size: initialPageSize,
        q: search || undefined,
        provider: providerFilter || undefined,
        language_mode: languageFilter || undefined,
        sort: "desc",
      });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transcriptions");
    } finally {
      setLoading(false);
    }
  }, [initialPageSize, languageFilter, page, providerFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchList();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchList]);

  const updateItem = useCallback(
    async (id: string, payload: UpdateTranscriptionPayload) => {
      const updated = await apiClient.updateTranscription(id, payload);
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...updated } : item)));
      return updated;
    },
    [],
  );

  const deleteItem = useCallback(
    async (id: string) => {
      await apiClient.deleteTranscription(id);
      await fetchList();
    },
    [fetchList],
  );

  return {
    items,
    total,
    page,
    setPage,
    totalPages,
    search,
    setSearch: (val: string) => {
      setPage(1);
      setSearch(val);
    },
    providerFilter,
    setProviderFilter: (val: string) => {
      setPage(1);
      setProviderFilter(val);
    },
    languageFilter,
    setLanguageFilter: (val: string) => {
      setPage(1);
      setLanguageFilter(val);
    },
    loading,
    error,
    refresh: fetchList,
    updateItem,
    deleteItem,
  };
}
