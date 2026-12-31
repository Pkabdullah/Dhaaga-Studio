"use client";

import { useEffect, useRef } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://dhaaga-studio-production.up.railway.app/api/v1";

export type SyncEventType = "products_updated" | "collections_updated" | "orders_updated";

export function useRealtimeSync(
  events: SyncEventType[],
  onSync: () => void,
  enabled = true
) {
  const callbackRef = useRef(onSync);
  const eventsKey = events.join(",");

  useEffect(() => {
    callbackRef.current = onSync;
  }, [onSync]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const trigger = () => callbackRef.current();
    const watched = eventsKey.split(",").filter(Boolean);

    let source: EventSource | null = null;
    try {
      source = new EventSource(`${API_URL}/events`);
      watched.forEach((evt) => {
        source?.addEventListener(evt, trigger);
      });
    } catch {
      // ignore if EventSource fails to initialize
    }

    const onFocus = () => trigger();
    const onVisibility = () => {
      if (document.visibilityState === "visible") trigger();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    // Lightweight safety net sync every 20s in case browser throttles background SSE
    const interval = setInterval(trigger, 20000);

    return () => {
      if (source) {
        watched.forEach((evt) => source?.removeEventListener(evt, trigger));
        source.close();
      }
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(interval);
    };
  }, [eventsKey, enabled]);
}
