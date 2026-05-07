import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { daysBetween } from "@/lib/dates";

/**
 * Record a practice session and recompute daily_activity + streak.
 * Idempotent for streak update: if last_active_date == today, no-op.
 */
export async function recordPractice(params: {
  userId: string;
  today: string; // YYYY-MM-DD in user's tz
  lessonYoutubeId: string;
  durationSec: number;
}) {
  const { userId, today, lessonYoutubeId, durationSec } = params;
  if (durationSec <= 0) return;

  await db.insert(schema.practiceSessions).values({
    id: crypto.randomUUID(),
    userId,
    lessonYoutubeId,
    durationSec,
    startedAt: new Date(),
  });

  const [user] = await db
    .select({ goal: schema.users.dailyGoalMinutes })
    .from(schema.users)
    .where(eq(schema.users.id, userId));
  const dailyGoalMin = user?.goal ?? 10;

  const [existing] = await db
    .select()
    .from(schema.dailyActivity)
    .where(and(eq(schema.dailyActivity.userId, userId), eq(schema.dailyActivity.date, today)));

  const addedMin = durationSec / 60;
  const newMinutes = (existing?.minutesPracticed ?? 0) + addedMin;
  const newSessions = (existing?.sessionsCount ?? 0) + 1;
  const newGoalMet = newMinutes >= dailyGoalMin;
  const wasGoalMet = existing?.goalMet ?? false;

  if (existing) {
    await db
      .update(schema.dailyActivity)
      .set({
        minutesPracticed: Math.round(newMinutes),
        sessionsCount: newSessions,
        goalMet: newGoalMet,
      })
      .where(
        and(eq(schema.dailyActivity.userId, userId), eq(schema.dailyActivity.date, today))
      );
  } else {
    await db.insert(schema.dailyActivity).values({
      userId,
      date: today,
      minutesPracticed: Math.round(newMinutes),
      sessionsCount: newSessions,
      goalMet: newGoalMet,
    });
  }

  if (newGoalMet && !wasGoalMet) {
    await bumpStreak(userId, today);
  }
}

async function bumpStreak(userId: string, today: string) {
  const [streak] = await db
    .select()
    .from(schema.streaks)
    .where(eq(schema.streaks.userId, userId));

  if (!streak) {
    await db
      .insert(schema.streaks)
      .values({ userId, currentStreak: 1, bestStreak: 1, lastActiveDate: today });
    return;
  }

  if (streak.lastActiveDate === today) return;

  let current: number;
  if (streak.lastActiveDate && daysBetween(streak.lastActiveDate, today) === 1) {
    current = streak.currentStreak + 1;
  } else {
    current = 1;
  }
  const best = Math.max(streak.bestStreak, current);

  await db
    .update(schema.streaks)
    .set({ currentStreak: current, bestStreak: best, lastActiveDate: today })
    .where(eq(schema.streaks.userId, userId));
}
