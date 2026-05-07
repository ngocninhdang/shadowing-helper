"use client";

type Props = {
  playing: boolean;
  rate: number;
  loopCurrent: boolean;
  hideTranscript: boolean;
  recording: boolean;
  onPlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRepeat: () => void;
  onRateChange: (rate: number) => void;
  onToggleLoop: () => void;
  onToggleHide: () => void;
  onToggleRecord: () => void;
};

const RATES = [0.5, 0.75, 1, 1.25, 1.5];

export function ControlsBar(props: Props) {
  const {
    playing,
    rate,
    loopCurrent,
    hideTranscript,
    recording,
    onPlayPause,
    onPrev,
    onNext,
    onRepeat,
    onRateChange,
    onToggleLoop,
    onToggleHide,
    onToggleRecord,
  } = props;

  return (
    <div className="flex flex-wrap items-center gap-2 p-3 border-t border-[color:var(--border)] bg-[color:var(--background)]">
      <IconButton label="Câu trước (←)" onClick={onPrev}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
      </IconButton>

      <IconButton label={playing ? "Tạm dừng (space)" : "Phát (space)"} onClick={onPlayPause} primary>
        {playing ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
        )}
      </IconButton>

      <IconButton label="Câu sau (→)" onClick={onNext}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/></svg>
      </IconButton>

      <IconButton label="Lặp câu (R)" onClick={onRepeat}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17 1l4 4-4 4V6H7v4H5V4h12zM7 23l-4-4 4-4v3h10v-4h2v6H7z"/></svg>
      </IconButton>

      <div className="w-px h-6 bg-[color:var(--border)] mx-1" />

      <button
        onClick={onToggleRecord}
        className={`btn-pill text-[13px] h-9 px-3 inline-flex items-center gap-2 ${recording ? "bg-rose-600 text-white animate-pulse" : "btn-secondary"}`}
        title={recording ? "Dừng thu (M)" : "Thu âm (M)"}
      >
        {recording ? (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.92V21h2v-3.08A7 7 0 0019 11h-2z"/></svg>
        )}
        {recording ? "Đang thu…" : "Thu âm"}
      </button>

      <button
        onClick={onToggleLoop}
        className={`btn-pill text-[13px] h-9 px-3 ${loopCurrent ? "btn-primary" : "btn-secondary"}`}
      >
        A-B loop
      </button>

      <div className="flex items-center gap-1 ml-auto">
        <span className="text-xs text-[color:var(--text-muted)] mr-1">Tốc độ</span>
        {RATES.map((r) => (
          <button
            key={r}
            onClick={() => onRateChange(r)}
            className={`px-2.5 h-9 rounded-full text-[13px] tabular-nums transition-colors ${
              rate === r
                ? "bg-[color:var(--accent)] text-white"
                : "text-[color:var(--foreground)] hover:bg-[color:var(--surface-muted)]"
            }`}
          >
            {r}×
          </button>
        ))}
      </div>

      <div className="w-px h-6 bg-[color:var(--border)] mx-1" />

      <button
        onClick={onToggleHide}
        className={`btn-pill text-[13px] h-9 px-3 ${hideTranscript ? "btn-primary" : "btn-secondary"}`}
      >
        {hideTranscript ? "Hiện" : "Ẩn"} transcript
      </button>
    </div>
  );
}

function IconButton({
  children,
  onClick,
  label,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
        primary
          ? "bg-[color:var(--accent)] text-white hover:bg-[color:var(--accent-hover)]"
          : "text-[color:var(--foreground)] hover:bg-[color:var(--surface-muted)]"
      }`}
    >
      {children}
    </button>
  );
}
