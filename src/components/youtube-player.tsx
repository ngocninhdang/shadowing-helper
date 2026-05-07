"use client";

import { useEffect, useRef } from "react";
import { loadYouTubeAPI, PlayerState, type YTPlayer } from "@/lib/youtube-iframe";

type Props = {
  videoId: string;
  onReady?: (player: YTPlayer) => void;
  onStateChange?: (state: number) => void;
  onTimeUpdate?: (currentSec: number) => void;
};

export function YouTubePlayer({ videoId, onReady, onStateChange, onTimeUpdate }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const tickerRef = useRef<number | null>(null);

  const readyRef = useRef(onReady);
  const stateRef = useRef(onStateChange);
  const timeRef = useRef(onTimeUpdate);
  readyRef.current = onReady;
  stateRef.current = onStateChange;
  timeRef.current = onTimeUpdate;

  useEffect(() => {
    let cancelled = false;
    let created: YTPlayer | null = null;

    loadYouTubeAPI().then((YT) => {
      if (cancelled || !containerRef.current) return;

      const mount = document.createElement("div");
      containerRef.current.innerHTML = "";
      containerRef.current.appendChild(mount);

      created = new YT.Player(mount, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onReady: (e) => {
            playerRef.current = e.target;
            readyRef.current?.(e.target);
            startTicker();
          },
          onStateChange: (e) => {
            stateRef.current?.(e.data);
            if (e.data === PlayerState.PLAYING) startTicker();
            else stopTicker();
          },
        },
      });
    });

    function startTicker() {
      stopTicker();
      const tick = () => {
        const p = playerRef.current;
        if (p) {
          try {
            timeRef.current?.(p.getCurrentTime());
          } catch {}
        }
        tickerRef.current = window.requestAnimationFrame(tick);
      };
      tickerRef.current = window.requestAnimationFrame(tick);
    }
    function stopTicker() {
      if (tickerRef.current != null) {
        cancelAnimationFrame(tickerRef.current);
        tickerRef.current = null;
      }
    }

    return () => {
      cancelled = true;
      stopTicker();
      try {
        created?.destroy();
      } catch {}
      playerRef.current = null;
    };
  }, [videoId]);

  return (
    <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
