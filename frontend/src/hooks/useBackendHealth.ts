"use client";

import { useCallback, useEffect, useState } from "react";

import { apiClient } from "@/lib/api-client";
import type { HealthResponse } from "@/types/stt";

export type BackendHealthState = "checking" | "online" | "offline";

export function useBackendHealth() {
  const [state, setState] = useState<BackendHealthState>("checking");
  const [health, setHealth] = useState<HealthResponse | null>(null);

  const check = useCallback(async () => {
    try {
      const res = await apiClient.health();
      setHealth(res);
      setState(res.database === "ok" ? "online" : "offline");
    } catch {
      setState("offline");
    }
  }, []);

  useEffect(() => {
    void check();
    const id = setInterval(() => {
      void check();
    }, 15000);
    return () => clearInterval(id);
  }, [check]);

  return { state, health, refreshHealth: check };
}
