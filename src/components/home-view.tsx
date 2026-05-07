"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { extractYouTubeId, thumbnailUrl } from "@/lib/youtube";
import { listLessons, removeLesson } from "@/lib/storage";
import type { Lesson } from "@/lib/types";
import { SiteNav } from "./site-nav";

export function HomeView() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setLessons(listLessons());
    setHydrated(true);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const id = extractYouTubeId(url);
    if (!id) {
      setError("Link YouTube không hợp lệ");
      return;
    }
    router.push(`/lesson/${id}`);
  }

  function handleRemove(youtubeId: string) {
    removeLesson(youtubeId);
    setLessons(listLessons());
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteNav />

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-3xl mx-auto px-6 pt-24 pb-16 text-center">
          <h1 className="headline text-5xl sm:text-6xl mb-5">
            Luyện shadowing với bất kỳ video YouTube nào.
          </h1>
          <p className="text-[19px] sm:text-[21px] text-[color:var(--text-muted)] leading-snug mb-10 max-w-xl mx-auto">
            Paste link. Nghe. Lặp câu. Nói theo. Tiến bộ mỗi ngày.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
            <input
              type="url"
              inputMode="url"
              placeholder="https://youtube.com/watch?v=..."
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError(null);
              }}
              className="flex-1 h-12 px-5 rounded-full border border-[color:var(--border)] bg-[color:var(--surface-muted)] text-[17px] outline-none focus:border-[color:var(--accent)] focus:bg-[color:var(--background)] transition-colors"
            />
            <button
              type="submit"
              className="btn-pill btn-primary h-12 px-8"
              disabled={!url.trim()}
            >
              Bắt đầu
            </button>
          </form>

          {error && (
            <p className="mt-3 text-sm text-red-500">{error}</p>
          )}
        </section>

        {/* Recent lessons */}
        <section className="max-w-6xl mx-auto px-6 pb-24">
          {hydrated && lessons.length > 0 && (
            <>
              <h2 className="text-[28px] font-semibold tracking-tight mb-6">Bài gần đây</h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {lessons.map((lesson) => (
                  <LessonCard
                    key={lesson.youtubeId}
                    lesson={lesson}
                    onRemove={() => handleRemove(lesson.youtubeId)}
                  />
                ))}
              </ul>
            </>
          )}

          {hydrated && lessons.length === 0 && (
            <div className="text-center py-12">
              <p className="text-[color:var(--text-muted)] text-[15px]">
                Chưa có bài nào. Paste link YouTube ở trên để bắt đầu.
              </p>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-[color:var(--border)] py-6">
        <p className="text-center text-xs text-[color:var(--text-muted)]">
          Shadowing Helper — luyện tiếng Anh qua shadowing
        </p>
      </footer>
    </div>
  );
}

function LessonCard({ lesson, onRemove }: { lesson: Lesson; onRemove: () => void }) {
  return (
    <li className="card overflow-hidden group relative">
      <a href={`/lesson/${lesson.youtubeId}`} className="block">
        <div className="aspect-video relative bg-[color:var(--surface-muted)]">
          <Image
            src={lesson.thumbnailUrl || thumbnailUrl(lesson.youtubeId)}
            alt={lesson.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
            unoptimized
          />
        </div>
        <div className="p-4">
          <h3 className="text-[17px] font-medium leading-snug line-clamp-2">
            {lesson.title || lesson.youtubeId}
          </h3>
          <p className="mt-1 text-xs text-[color:var(--text-muted)]">
            {formatRelative(lesson.lastOpenedAt)}
          </p>
        </div>
      </a>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onRemove();
        }}
        aria-label="Xoá bài"
        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-sm"
      >
        ×
      </button>
    </li>
  );
}

function formatRelative(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "vừa xong";
  if (min < 60) return `${min} phút trước`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} giờ trước`;
  const day = Math.floor(hour / 24);
  if (day < 30) return `${day} ngày trước`;
  return new Date(ts).toLocaleDateString("vi-VN");
}
