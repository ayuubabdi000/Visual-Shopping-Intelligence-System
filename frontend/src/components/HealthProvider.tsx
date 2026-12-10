"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { checkHealth, type HealthStatus } from "@/lib/api";

const POLL_WHILE_DOWN_MS = 5_000;

type HealthContextValue = {
  /** null while the first check is running */
  health: HealthStatus | null;
  /** true while any check is in flight */
  checking: boolean;
  refresh: () => Promise<HealthStatus | null>;
};

const HealthContext = createContext<HealthContextValue | null>(null);

/** Shares one backend health check between the directory rail and the search area. */
export function HealthProvider({ children }: { children: ReactNode }) {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setChecking(true);
    try {
      const result = await checkHealth(controller.signal);
      setHealth(result);
      return result;
    } catch {
      return null; // aborted by a newer check
    } finally {
      if (controllerRef.current === controller) setChecking(false);
    }
  }, []);

  // First check on mount
  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;
    checkHealth(controller.signal)
      .then(setHealth)
      .catch(() => {}); // aborted on unmount
    return () => controller.abort();
  }, []);

  // While the server is down (e.g. still warming up), keep checking so the page recovers by itself
  const isDown = health !== null && !health.ok;
  useEffect(() => {
    if (!isDown) return;
    const timer = setInterval(() => void refresh(), POLL_WHILE_DOWN_MS);
    return () => clearInterval(timer);
  }, [isDown, refresh]);

  // Coming back to the tab is a good moment to re-check
  useEffect(() => {
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  return <HealthContext.Provider value={{ health, checking, refresh }}>{children}</HealthContext.Provider>;
}

export function useHealth(): HealthContextValue {
  const value = useContext(HealthContext);
  if (!value) throw new Error("useHealth must be used inside <HealthProvider>");
  return value;
}
