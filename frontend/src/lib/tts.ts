export function isTTSSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking(): void {
  if (!isTTSSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakText(
  text: string,
  options?: {
    lang?: string;
    onEnd?: () => void;
    onError?: () => void;
  },
): boolean {
  if (!isTTSSupported() || !text.trim()) return false;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  // Prefer Indian English / Hindi voice when available
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  utterance.lang = options?.lang || (hasDevanagari ? "hi-IN" : "en-IN");
  utterance.rate = 1.0;

  if (options?.onEnd) utterance.onend = options.onEnd;
  if (options?.onError) utterance.onerror = options.onError;

  window.speechSynthesis.speak(utterance);
  return true;
}
