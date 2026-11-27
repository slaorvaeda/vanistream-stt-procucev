export type ExportFormat = "txt" | "json" | "srt";

export interface TranscriptionSegment {
  id: string;
  sequence_index: number;
  text: string;
  language: string | null;
  start_ms: number;
  end_ms: number;
  confidence: number | null;
  created_at: string;
}

export interface Transcription {
  id: string;
  title: string;
  full_text: string;
  language_mode: string;
  detected_languages: string[];
  tags: string[];
  provider: string;
  duration_seconds: number;
  status: "recording" | "completed" | "failed";
  created_at: string;
  updated_at: string;
  segments?: TranscriptionSegment[];
}

export interface PaginatedTranscriptions {
  items: Transcription[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CreateTranscriptionPayload {
  title?: string;
  full_text: string;
  language_mode?: string;
  detected_languages?: string[];
  tags?: string[];
  provider?: string;
  duration_seconds?: number;
  status?: "recording" | "completed" | "failed";
  segments?: Array<{
    sequence_index: number;
    text: string;
    language?: string | null;
    start_ms: number;
    end_ms: number;
    confidence?: number | null;
  }>;
}

export interface UpdateTranscriptionPayload {
  title?: string;
  full_text?: string;
  language_mode?: string;
  detected_languages?: string[];
  tags?: string[];
  status?: "recording" | "completed" | "failed";
}
