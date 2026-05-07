import { NextResponse } from "next/server";
import {
  YoutubeTranscript,
  YoutubeTranscriptNotAvailableLanguageError,
} from "youtube-transcript/dist/youtube-transcript.esm.js";
import type { CaptionsResponse, TranscriptLine } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: Request): Promise<NextResponse<CaptionsResponse>> {
  const { searchParams } = new URL(req.url);
  const videoId = searchParams.get("videoId");
  const requestedLang = searchParams.get("lang");

  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return NextResponse.json({ ok: false, error: "Invalid videoId" }, { status: 400 });
  }

  try {
    const raw = await fetchWithFallback(videoId, requestedLang);
    const lines = normalize(raw);
    if (lines.length === 0) {
      return NextResponse.json({ ok: false, error: "No captions found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, lines });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch captions";
    console.error("[captions]", { videoId, requestedLang, message });
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

async function fetchWithFallback(videoId: string, requestedLang: string | null) {
  if (!requestedLang) {
    // No specific lang requested — try English first, fall back to first available
    try {
      return await YoutubeTranscript.fetchTranscript(videoId, { lang: "en" });
    } catch (err) {
      if (err instanceof YoutubeTranscriptNotAvailableLanguageError) {
        return await YoutubeTranscript.fetchTranscript(videoId);
      }
      throw err;
    }
  }
  return await YoutubeTranscript.fetchTranscript(videoId, { lang: requestedLang });
}

function normalize(raw: Array<{ text: string; offset: number; duration: number }>): TranscriptLine[] {
  const hasDecimal = raw.some((r) => r.offset % 1 !== 0 || r.duration % 1 !== 0);
  const scale = hasDecimal ? 1000 : 1;
  return raw
    .map((r) => ({
      start: Math.round(r.offset * scale),
      end: Math.round((r.offset + r.duration) * scale),
      text: r.text.replace(/\s+/g, " ").trim(),
    }))
    .filter((l) => l.text.length > 0)
    .sort((a, b) => a.start - b.start);
}
