"use client";

import { useEffect, useRef } from "react";

const HEARTBEAT_SEC = 30;

/**
 * Tracks accumulated play time. Sends batches to /api/sessions every HEARTBEAT_SEC
 * while playing, plus a final flush on unmount / pagehide.
 */
export function useSessionTracker(params: {
  youtubeId: string;
  playing: boolean;
  enabled: boolean;
}) {
  const { youtubeId, playing, enabled } = params;
  const accumulatedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  // Accumulate while playing (real-time wall clock)
  useEffect(() => {
    if (!enabled) return;
    if (!playing) {
      lastTickRef.current = null;
      return;
    }
    lastTickRef.current = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      if (lastTickRef.current != null) {
        accumulatedRef.current += (now - lastTickRef.current) / 1000;
      }
      lastTickRef.current = now;
    }, 1000);
    return () => {
      const now = performance.now();
      if (lastTickRef.current != null) {
        accumulatedRef.current += (now - lastTickRef.current) / 1000;
      }
      lastTickRef.current = null;
      clearInterval(interval);
    };
  }, [playing, enabled]);

  // Heartbeat flush
  useEffect(() => {
    if (!enabled) return;
    timerRef.current = window.setInterval(() => {
      flush(youtubeId, accumulatedRef);
    }, HEARTBEAT_SEC * 1000);
    const onHide = () => flush(youtubeId, accumulatedRef, true);
    window.addEventListener("pagehide", onHide);
    return () => {
      if (timerRef.current != null) clearInterval(timerRef.current);
      window.removeEventListener("pagehide", onHide);
      flush(youtubeId, accumulatedRef);
    };
  }, [youtubeId, enabled]);
}

function flush(
  youtubeId: string,
  ref: React.MutableRefObject<number>,
  useBeacon = false
) {
  const secs = Math.round(ref.current);
  if (secs <= 0) return;
  ref.current -= secs;

  const payload = JSON.stringify({
    lessonYoutubeId: youtubeId,
    durationSec: secs,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });

  if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
    navigator.sendBeacon(
      "/api/sessions",
      new Blob([payload], { type: "application/json" })
    );
    return;
  }

  fetch("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {
    // best-effort, push back so next flush retries
    ref.current += secs;
  });
}
