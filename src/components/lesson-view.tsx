"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { YouTubePlayer } from "./youtube-player";
import { TranscriptPanel } from "./transcript-panel";
import { ControlsBar } from "./controls-bar";
import { RecordingsList } from "./recordings-list";
import { SiteNav } from "./site-nav";
import { useSessionTracker } from "@/lib/use-session-tracker";
import { PlayerState, type YTPlayer } from "@/lib/youtube-iframe";
import { thumbnailUrl } from "@/lib/youtube";
import { upsertLesson } from "@/lib/storage";
import { startRecording, type RecorderHandle } from "@/lib/recorder";
import type { CaptionsResponse, Recording, TranscriptLine } from "@/lib/types";

type LoadState = "loading" | "ready" | "no-captions" | "error";

export function LessonView({ youtubeId }: { youtubeId: string }) {
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentMs, setCurrentMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [loopCurrent, setLoopCurrent] = useState(false);
  const [hideTranscript, setHideTranscript] = useState(false);

  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef<RecorderHandle | null>(null);

  const playerRef = useRef<YTPlayer | null>(null);

  const { isSignedIn } = useAuth();
  useSessionTracker({ youtubeId, playing, enabled: !!isSignedIn });

  const activeIndex = useMemo(() => findActiveIndex(lines, currentMs), [lines, currentMs]);
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

  // Fetch captions on mount
  useEffect(() => {
    let cancelled = false;
    setLoadState("loading");
    fetch(`/api/captions?videoId=${youtubeId}`)
      .then((r) => r.json() as Promise<CaptionsResponse>)
      .then((data) => {
        if (cancelled) return;
        if (data.ok) {
          setLines(data.lines);
          setLoadState("ready");
        } else {
          setLoadState("no-captions");
          setLoadError(data.error);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadState("error");
        setLoadError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [youtubeId]);

  // Save lesson to localStorage when player reports title
  const handleReady = useCallback(
    (p: YTPlayer) => {
      playerRef.current = p;
      try {
        const data = p.getVideoData();
        upsertLesson({
          youtubeId,
          title: data.title || youtubeId,
          thumbnailUrl: thumbnailUrl(youtubeId),
        });
      } catch {}
    },
    [youtubeId]
  );

  const handleStateChange = useCallback((state: number) => {
    setPlaying(state === PlayerState.PLAYING);
  }, []);

  const handleTimeUpdate = useCallback(
    (sec: number) => {
      const ms = Math.round(sec * 1000);
      setCurrentMs(ms);

      if (loopCurrent && activeIndexRef.current >= 0) {
        const line = lines[activeIndexRef.current];
        if (line && ms >= line.end) {
          playerRef.current?.seekTo(line.start / 1000, true);
        }
      }
    },
    [loopCurrent, lines]
  );

  // Actions
  const playPause = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (p.getPlayerState() === PlayerState.PLAYING) p.pauseVideo();
    else p.playVideo();
  }, []);

  const jumpTo = useCallback((line: TranscriptLine) => {
    playerRef.current?.seekTo(line.start / 1000, true);
    playerRef.current?.playVideo();
  }, []);

  const prev = useCallback(() => {
    const idx = activeIndexRef.current;
    if (idx > 0) jumpTo(lines[idx - 1]);
    else if (lines[0]) jumpTo(lines[0]);
  }, [lines, jumpTo]);

  const next = useCallback(() => {
    const idx = activeIndexRef.current;
    if (idx >= 0 && idx < lines.length - 1) jumpTo(lines[idx + 1]);
  }, [lines, jumpTo]);

  const repeat = useCallback(() => {
    const idx = activeIndexRef.current;
    if (idx >= 0) jumpTo(lines[idx]);
  }, [lines, jumpTo]);

  const selectLine = useCallback(
    (i: number) => {
      const line = lines[i];
      if (line) jumpTo(line);
    },
    [lines, jumpTo]
  );

  const changeRate = useCallback((r: number) => {
    setRate(r);
    playerRef.current?.setPlaybackRate(r);
  }, []);

  const stopRecord = useCallback(async () => {
    const rec = recorderRef.current;
    recorderRef.current = null;
    setIsRecording(false);
    if (!rec) return;

    const result = await rec.stop();
    if (!result) return;
    setRecordings((prev) => [
      ...prev,
      { audioUrl: result.url, createdAt: Date.now() },
    ]);
  }, []);

  const startRecord = useCallback(async () => {
    if (recorderRef.current) return;
    try {
      const handle = await startRecording();
      recorderRef.current = handle;
      setIsRecording(true);
    } catch (err) {
      console.error("Mic error", err);
      alert(
        err instanceof Error && err.name === "NotAllowedError"
          ? "Cần cấp quyền microphone cho trình duyệt."
          : "Không thể truy cập microphone."
      );
    }
  }, []);

  const toggleRecord = useCallback(() => {
    if (recorderRef.current) stopRecord();
    else startRecord();
  }, [startRecord, stopRecord]);

  const deleteRecord = useCallback((createdAt: number) => {
    setRecordings((prev) => {
      const target = prev.find((r) => r.createdAt === createdAt);
      if (target?.audioUrl) URL.revokeObjectURL(target.audioUrl);
      return prev.filter((r) => r.createdAt !== createdAt);
    });
  }, []);

  const recordingsRef = useRef(recordings);
  recordingsRef.current = recordings;
  useEffect(() => {
    return () => {
      recordingsRef.current.forEach((r) => {
        if (r.audioUrl) URL.revokeObjectURL(r.audioUrl);
      });
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        playPause();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        prev();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        next();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        repeat();
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        toggleRecord();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playPause, prev, next, repeat, toggleRecord]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteNav trailing={<span className="text-[color:var(--text-muted)] text-sm">/ Luyện tập</span>} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="space-y-4 min-w-0">
          <YouTubePlayer
            videoId={youtubeId}
            onReady={handleReady}
            onStateChange={handleStateChange}
            onTimeUpdate={handleTimeUpdate}
          />
          <ControlsBar
            playing={playing}
            rate={rate}
            loopCurrent={loopCurrent}
            hideTranscript={hideTranscript}
            recording={isRecording}
            onPlayPause={playPause}
            onPrev={prev}
            onNext={next}
            onRepeat={repeat}
            onRateChange={changeRate}
            onToggleLoop={() => setLoopCurrent((v) => !v)}
            onToggleHide={() => setHideTranscript((v) => !v)}
            onToggleRecord={toggleRecord}
          />
          <RecordingsList recordings={recordings} onDelete={deleteRecord} />
          <ShortcutsHint />
        </section>

        <aside className="card flex flex-col min-h-[480px] lg:min-h-0 lg:max-h-[calc(100vh-7rem)]">
          <div className="px-4 py-3 border-b border-[color:var(--border)] flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">Transcript</h2>
            {loadState === "ready" && (
              <span className="text-xs text-[color:var(--text-muted)]">{lines.length} câu</span>
            )}
          </div>
          {loadState === "loading" && (
            <div className="flex-1 flex items-center justify-center text-sm text-[color:var(--text-muted)]">
              Đang tải transcript…
            </div>
          )}
          {loadState === "no-captions" && (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 p-6">
              <p className="text-[15px]">Video này không có phụ đề</p>
              <p className="text-xs text-[color:var(--text-muted)]">{loadError}</p>
            </div>
          )}
          {loadState === "error" && (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 p-6">
              <p className="text-[15px]">Lỗi tải transcript</p>
              <p className="text-xs text-[color:var(--text-muted)]">{loadError}</p>
            </div>
          )}
          {loadState === "ready" && (
            <TranscriptPanel
              lines={lines}
              activeIndex={activeIndex}
              hidden={hideTranscript}
              onSelect={selectLine}
            />
          )}
        </aside>
      </main>
    </div>
  );
}

function findActiveIndex(lines: TranscriptLine[], ms: number): number {
  if (lines.length === 0) return -1;
  // binary search
  let lo = 0;
  let hi = lines.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const line = lines[mid];
    if (ms < line.start) hi = mid - 1;
    else if (ms >= line.end) lo = mid + 1;
    else return mid;
  }
  // no exact match — return the last line that started before ms
  return Math.max(-1, hi);
}

function ShortcutsHint() {
  return (
    <div className="text-xs text-[color:var(--text-muted)] px-3">
      Phím tắt: <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--surface-muted)] border border-[color:var(--border)]">Space</kbd> play/pause ·{" "}
      <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--surface-muted)] border border-[color:var(--border)]">← →</kbd> câu trước/sau ·{" "}
      <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--surface-muted)] border border-[color:var(--border)]">R</kbd> lặp câu ·{" "}
      <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--surface-muted)] border border-[color:var(--border)]">M</kbd> thu âm
    </div>
  );
}
