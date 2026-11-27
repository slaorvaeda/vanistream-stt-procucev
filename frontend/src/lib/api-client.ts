import { APP_CONFIG } from "@/lib/config";
import type { HealthResponse, STTProviderInfo } from "@/types/stt";
import type {
  CreateTranscriptionPayload,
  ExportFormat,
  PaginatedTranscriptions,
  Transcription,
  UpdateTranscriptionPayload,
} from "@/types/transcription";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${APP_CONFIG.apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) message = String(data.detail);
    } catch {
      // ignore non-JSON error bodies
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export interface ListTranscriptionsParams {
  page?: number;
  page_size?: number;
  q?: string;
  provider?: string;
  language_mode?: string;
  sort?: "asc" | "desc";
}

export const apiClient = {
  health: () => request<HealthResponse>("/health"),

  listProviders: () => request<STTProviderInfo[]>("/providers"),

  listTranscriptions: (params: ListTranscriptionsParams = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.page_size) query.set("page_size", String(params.page_size));
    if (params.q?.trim()) query.set("q", params.q.trim());
    if (params.provider) query.set("provider", params.provider);
    if (params.language_mode) query.set("language_mode", params.language_mode);
    if (params.sort) query.set("sort", params.sort);
    const qs = query.toString();
    return request<PaginatedTranscriptions>(`/transcriptions${qs ? `?${qs}` : ""}`);
  },

  getTranscription: (id: string) => request<Transcription>(`/transcriptions/${id}`),

  createTranscription: (payload: CreateTranscriptionPayload) =>
    request<Transcription>("/transcriptions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateTranscription: (id: string, payload: UpdateTranscriptionPayload) =>
    request<Transcription>(`/transcriptions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteTranscription: (id: string) =>
    request<void>(`/transcriptions/${id}`, {
      method: "DELETE",
    }),

  getExportUrl: (id: string, format: ExportFormat) =>
    `${APP_CONFIG.apiBaseUrl}/transcriptions/${id}/export?format=${format}`,
};
