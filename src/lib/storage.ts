"use client";

import type { Lesson } from "./types";

const KEY = "shadowing-helper:lessons";

function read(): Lesson[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(lessons: Lesson[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(lessons));
}

export function listLessons(): Lesson[] {
  return read().sort((a, b) => b.lastOpenedAt - a.lastOpenedAt);
}

export function upsertLesson(lesson: Omit<Lesson, "addedAt" | "lastOpenedAt"> & Partial<Pick<Lesson, "addedAt" | "lastOpenedAt">>): Lesson {
  const lessons = read();
  const now = Date.now();
  const existing = lessons.find((l) => l.youtubeId === lesson.youtubeId);
  const merged: Lesson = {
    youtubeId: lesson.youtubeId,
    title: lesson.title,
    thumbnailUrl: lesson.thumbnailUrl,
    addedAt: existing?.addedAt ?? now,
    lastOpenedAt: now,
  };
  const next = [merged, ...lessons.filter((l) => l.youtubeId !== lesson.youtubeId)];
  write(next);
  return merged;
}

export function removeLesson(youtubeId: string) {
  write(read().filter((l) => l.youtubeId !== youtubeId));
}

export function touchLesson(youtubeId: string) {
  const lessons = read();
  const target = lessons.find((l) => l.youtubeId === youtubeId);
  if (!target) return;
  target.lastOpenedAt = Date.now();
  write(lessons);
}
