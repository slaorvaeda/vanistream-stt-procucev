"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useAudioCapture } from "@/hooks/useAudioCapture";
import { apiClient } from "@/lib/api-client";
import { TranscribeWSClient } from "@/lib/ws-client";
import type {
  LanguageMode,
  LiveSegment,
  STTProviderInfo,
  WSConnectionState,
  WSTranscriptEvent,
} from "@/types/stt";

export function useRealtimeTranscription(onSessionSaved?: (id: string) => void) {
  const [providers, setProviders] = useState<STTProviderInfo[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string>("gemini_live");
  const [languageMode, setLanguageMode] = useState<LanguageMode>("auto");
  const [sessionTitle, setSessionTitle] = useState<string>("");
  const [autoSave, setAutoSave] = useState<boolean>(true);

  const [connectionState, setConnectionState] = useState<WSConnectionState>("idle");
  const [interimText, setInterimText] = useState<string>("");
  const [segments, setSegments] = useState<LiveSegment[]>([]);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const wsRef = useRef<TranscribeWSClient | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onSavedRef = useRef(onSessionSaved);
  onSavedRef.current = onSessionSaved;

  const audioCapture = useAudioCapture((pcmBuffer) => {
    wsRef.current?.sendAudio(pcmBuffer);
  });

  useEffect(() => {
    let active = true;
    apiClient
      .listProviders()
      .then((list) => {
        if (!active) return;
        setProviders(list);
        const preferred = list.find((p) => p.available);
        if (preferred) {
          setSelectedProvider(preferred.id);
        }
      })
      .catch(() => {
        // handled by health banner
      });
    return () => {
      active = false;
    };
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const handleEvent = useCallback((event: WSTranscriptEvent) => {
    switch (event.type) {
      case "interim":
        setInterimText(event.text || "");
        break;
      case "final":
        setInterimText("");
        if (event.text?.trim()) {
          setSegments((prev) => [
            ...prev,
            {
              id: `${Date.now()}-${prev.length}`,
              text: event.text!.trim(),
              language: event.language ?? null,
              start_ms: event.start_ms ?? 0,
              end_ms: event.end_ms ?? 0,
            },
          ]);
        }
        break;
      case "saved":
        if (event.transcription_id) {
          setSavedId(event.transcription_id);
          onSavedRef.current?.(event.transcription_id);
        }
        break;
      case "error":
        setError(event.message || "Streaming error");
        setConnectionState("error");
        break;
      case "closed":
        setConnectionState("idle");
        break;
    }
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    setSavedId(null);
    setInterimText("");
    setSegments([]);
    setElapsedSeconds(0);
    setConnectionState("connecting");

    const ws = new TranscribeWSClient();
    wsRef.current = ws;

    try {
      await ws.connect({
        provider: selectedProvider,
        languageMode,
        autoSave,
        title: sessionTitle,
        onEvent: handleEvent,
        onError: (msg) => {
          setError(msg);
          setConnectionState("error");
        },
        onClose: () => {
          stopTimer();
          void audioCapture.stop();
          setConnectionState((prev) => (prev === "error" ? "error" : "idle"));
        },
      });

      await audioCapture.start();
      setConnectionState("recording");
      timerRef.current = setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      ws.close();
      await audioCapture.stop();
      stopTimer();
      setError(err instanceof Error ? err.message : "Failed to start recording");
      setConnectionState("error");
    }
  }, [
    audioCapture,
    autoSave,
    handleEvent,
    languageMode,
    selectedProvider,
    sessionTitle,
    stopTimer,
  ]);

  const stopRecording = useCallback(async () => {
    setConnectionState("stopping");
    stopTimer();
    await audioCapture.stop();
    wsRef.current?.stop(autoSave, sessionTitle);
  }, [audioCapture, autoSave, sessionTitle, stopTimer]);

  const clearTranscript = useCallback(() => {
    setInterimText("");
    setSegments([]);
    setSavedId(null);
    setError(null);
    setElapsedSeconds(0);
  }, []);

  const manualSave = useCallback(async () => {
    const fullText = segments.map((s) => s.text).join(" ").trim();
    if (!fullText) return null;
    const saved = await apiClient.createTranscription({
      title: sessionTitle.trim() || undefined,
      full_text: fullText,
      language_mode: languageMode,
      provider: selectedProvider,
      duration_seconds: elapsedSeconds,
      segments: segments.map((s, idx) => ({
        sequence_index: idx,
        text: s.text,
        language: s.language,
        start_ms: s.start_ms,
        end_ms: s.end_ms,
      })),
    });
    setSavedId(saved.id);
    onSavedRef.current?.(saved.id);
    return saved;
  }, [elapsedSeconds, languageMode, segments, selectedProvider, sessionTitle]);

  useEffect(() => {
    return () => {
      stopTimer();
      wsRef.current?.close();
      void audioCapture.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fullText = useMemo(
    () => segments.map((s) => s.text).join(" ").trim(),
    [segments],
  );

  return {
    providers,
    selectedProvider,
    setSelectedProvider,
    languageMode,
    setLanguageMode,
    sessionTitle,
    setSessionTitle,
    autoSave,
    setAutoSave,
    connectionState,
    volumeLevel: audioCapture.volumeLevel,
    interimText,
    segments,
    fullText,
    savedId,
    error,
    elapsedSeconds,
    startRecording,
    stopRecording,
    clearTranscript,
    manualSave,
  };
}
