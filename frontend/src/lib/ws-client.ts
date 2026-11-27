import { APP_CONFIG } from "@/lib/config";
import type { LanguageMode, WSTranscriptEvent } from "@/types/stt";

export interface TranscribeConnectOptions {
  provider: string;
  languageMode: LanguageMode;
  autoSave: boolean;
  title?: string;
  onEvent: (event: WSTranscriptEvent) => void;
  onError: (message: string) => void;
  onClose: () => void;
}

export class TranscribeWSClient {
  private ws: WebSocket | null = null;
  private keepaliveTimer: ReturnType<typeof setInterval> | null = null;

  connect(options: TranscribeConnectOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      const params = new URLSearchParams({
        provider: options.provider,
        language_mode: options.languageMode,
        auto_save: String(options.autoSave),
      });
      if (options.title?.trim()) {
        params.set("title", options.title.trim());
      }

      const url = `${APP_CONFIG.wsBaseUrl}/ws/transcribe?${params.toString()}`;
      const ws = new WebSocket(url);
      ws.binaryType = "arraybuffer";
      this.ws = ws;

      let settled = false;

      ws.onopen = () => {
        this.keepaliveTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ action: "ping" }));
          }
        }, 20000);
      };

      ws.onmessage = (msg) => {
        if (typeof msg.data !== "string") return;
        try {
          const event = JSON.parse(msg.data) as WSTranscriptEvent;
          if (event.type === "ready" && !settled) {
            settled = true;
            resolve();
          } else if (event.type === "error" && !settled) {
            settled = true;
            reject(new Error(event.message || "Failed to initialize STT session"));
          }
          options.onEvent(event);
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        const errMsg = "WebSocket connection error";
        if (!settled) {
          settled = true;
          reject(new Error(errMsg));
        } else {
          options.onError(errMsg);
        }
      };

      ws.onclose = () => {
        this.clearTimer();
        if (!settled) {
          settled = true;
          reject(new Error("WebSocket closed before ready"));
        }
        options.onClose();
      };
    });
  }

  sendAudio(pcmBuffer: ArrayBuffer): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(pcmBuffer);
    }
  }

  stop(autoSave: boolean, title?: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          action: "stop",
          auto_save: autoSave,
          ...(title?.trim() ? { title: title.trim() } : {}),
        }),
      );
    }
  }

  close(): void {
    this.clearTimer();
    if (this.ws) {
      if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
        this.ws.close();
      }
      this.ws = null;
    }
  }

  private clearTimer(): void {
    if (this.keepaliveTimer) {
      clearInterval(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
  }
}
