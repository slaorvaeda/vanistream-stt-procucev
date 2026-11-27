"use client";

import { useCallback, useRef, useState } from "react";

export function useAudioCapture(onPCMFrame: (buffer: ArrayBuffer) => void) {
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [isCapturing, setIsCapturing] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const onFrameRef = useRef(onPCMFrame);
  onFrameRef.current = onPCMFrame;

  const stop = useCallback(async () => {
    if (workletNodeRef.current) {
      workletNodeRef.current.disconnect();
      workletNodeRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      await audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setVolumeLevel(0);
    setIsCapturing(false);
  }, []);

  const start = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Microphone access requires HTTPS or localhost in a modern browser.",
      );
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    streamRef.current = stream;

    const audioCtx = new AudioContext();
    audioCtxRef.current = audioCtx;
    await audioCtx.audioWorklet.addModule("/worklets/pcm-processor.js");

    const source = audioCtx.createMediaStreamSource(stream);
    const workletNode = new AudioWorkletNode(audioCtx, "pcm-processor");
    workletNodeRef.current = workletNode;

    workletNode.port.onmessage = (event: MessageEvent<{ pcm: ArrayBuffer; rms: number }>) => {
      const { pcm, rms } = event.data;
      setVolumeLevel(Math.min(1, rms * 6));
      onFrameRef.current(pcm);
    };

    source.connect(workletNode);
    setIsCapturing(true);
  }, []);

  return { start, stop, volumeLevel, isCapturing };
}
