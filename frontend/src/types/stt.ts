export type LanguageMode = "auto" | "hi-en" | "hi" | "en";

export interface STTProviderInfo {
  id: string;
  name: string;
  kind: "cloud_api" | "self_hosted_opensource" | "mock";
  description: string;
  available: boolean;
  unavailable_reason: string | null;
  supports_streaming: boolean;
  supported_languages: string[];
}

export interface HealthResponse {
  status: string;
  database: string;
  environment: string;
  default_provider: string;
}

export type WSConnectionState =
  | "idle"
  | "connecting"
  | "recording"
  | "stopping"
  | "error";

export interface WSTranscriptEvent {
  type: "ready" | "interim" | "final" | "saved" | "pong" | "error" | "closed";
  text?: string;
  language?: string;
  start_ms?: number;
  end_ms?: number;
  provider?: string;
  transcription_id?: string;
  message?: string;
}

export interface LiveSegment {
  id: string;
  text: string;
  language: string | null;
  start_ms: number;
  end_ms: number;
}
