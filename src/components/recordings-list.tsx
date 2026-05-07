"use client";

import type { Recording } from "@/lib/types";

export function RecordingsList({
  recordings,
  onDelete,
}: {
  recordings: Recording[];
  onDelete: (createdAt: number) => void;
}) {
  if (recordings.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[color:var(--border)] p-3">
      <div className="flex items-center justify-between mb-2 px-1">
        <h3 className="text-[13px] font-semibold">Bản thu ({recordings.length})</h3>
      </div>
      <ul className="space-y-2">
        {recordings.map((r) => (
          <li
            key={r.createdAt}
            className="flex items-center gap-3 p-2 rounded-xl bg-[color:var(--surface-muted)]"
          >
            <span className="text-xs text-[color:var(--text-muted)] tabular-nums min-w-[52px]">
              {formatTime(r.createdAt)}
            </span>
            <audio src={r.audioUrl} controls className="flex-1 h-8" />
            <button
              onClick={() => onDelete(r.createdAt)}
              className="text-xs w-7 h-7 rounded-full hover:bg-[color:var(--background)] text-[color:var(--text-muted)]"
              title="Xoá"
              aria-label="Xoá bản thu"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}:${d.getSeconds().toString().padStart(2, "0")}`;
}
