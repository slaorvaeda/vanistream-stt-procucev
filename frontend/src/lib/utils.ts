export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatTimestampMs(ms: number): string {
  const totalSecs = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function languageLabel(code: string | null | undefined): string {
  switch (code) {
    case "hi":
      return "Hindi";
    case "en":
      return "English";
    case "hi-en":
      return "Hinglish";
    case "auto":
      return "Auto (HI + EN)";
    default:
      return code ? code.toUpperCase() : "Multilingual";
  }
}

export function providerLabel(providerId: string): string {
  switch (providerId) {
    case "gemini_live":
      return "Gemini Live";
    case "faster_whisper":
      return "Faster-Whisper";
    case "mock":
      return "Demo Simulator";
    default:
      return providerId;
  }
}
