import { NextResponse } from "next/server";
import { ensureUser } from "@/server/ensure-user";
import { recordPractice } from "@/server/streak";
import { todayInTZ } from "@/lib/dates";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await ensureUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { lessonYoutubeId, durationSec, timezone } = (body ?? {}) as {
    lessonYoutubeId?: unknown;
    durationSec?: unknown;
    timezone?: unknown;
  };

  if (
    typeof lessonYoutubeId !== "string" ||
    !/^[a-zA-Z0-9_-]{11}$/.test(lessonYoutubeId) ||
    typeof durationSec !== "number" ||
    !Number.isFinite(durationSec) ||
    durationSec < 0 ||
    durationSec > 24 * 60 * 60
  ) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const tz = typeof timezone === "string" && timezone ? timezone : user.timezone;
  const today = todayInTZ(tz);

  try {
    await recordPractice({
      userId: user.id,
      today,
      lessonYoutubeId,
      durationSec: Math.round(durationSec),
    });
  } catch (err) {
    console.error("[sessions]", err);
    return NextResponse.json({ error: "Failed to record" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
