"use client";

import { useEffect, useRef } from "react";
import type { TranscriptLine } from "@/lib/types";

type Props = {
  lines: TranscriptLine[];
  activeIndex: number;
  hidden?: boolean;
  onSelect: (index: number) => void;
};

export function TranscriptPanel({ lines, activeIndex, hidden, onSelect }: Props) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (activeIndex < 0 || !listRef.current) return;
    const el = listRef.current.children[activeIndex] as HTMLElement | undefined;
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeIndex]);

  if (lines.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-[color:var(--text-muted)] text-sm p-8">
        Không có transcript
      </div>
    );
  }

  return (
    <ul
      ref={listRef}
      className={`flex-1 overflow-y-auto scroll-thin p-4 space-y-1 ${hidden ? "blur-md select-none" : ""}`}
    >
      {lines.map((line, i) => (
        <li
          key={`${line.start}-${i}`}
          onClick={() => onSelect(i)}
          className={`transcript-line ${i === activeIndex ? "active" : ""}`}
        >
          <span className="text-[11px] text-[color:var(--text-muted)] mr-2 tabular-nums">
            {formatTime(line.start)}
          </span>
          <span className="text-[17px]">{line.text}</span>
        </li>
      ))}
    </ul>
  );
}

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
