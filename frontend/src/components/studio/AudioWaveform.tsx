"use client";

import { useEffect, useRef } from "react";

interface AudioWaveformProps {
  volumeLevel: number;
  active: boolean;
}

export function AudioWaveform({ volumeLevel, active }: AudioWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const barsRef = useRef<number[]>(new Array(32).fill(0.08));

  useEffect(() => {
    const bars = barsRef.current;
    bars.shift();
    bars.push(active ? Math.max(0.1, volumeLevel) : 0.08);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);

    const barWidth = width / bars.length;
    bars.forEach((level, idx) => {
      const barHeight = Math.max(4, level * (height - 6));
      const x = idx * barWidth + 1.5;
      const y = (height - barHeight) / 2;
      ctx.fillStyle = active
        ? idx > bars.length - 8
          ? "#f94b1a"
          : "#fb714c"
        : "#d4d4d8";
      ctx.beginPath();
      ctx.roundRect(x, y, Math.max(2.5, barWidth - 3), barHeight, 3);
      ctx.fill();
    });
  }, [volumeLevel, active]);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={32}
      className="h-8 w-36 rounded-full bg-zinc-100/90 px-2 ring-1 ring-black/5 sm:w-44"
    />
  );
}

