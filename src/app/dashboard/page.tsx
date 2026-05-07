import { redirect } from "next/navigation";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { ensureUser } from "@/server/ensure-user";
import { addDays, todayInTZ } from "@/lib/dates";
import { SiteNav } from "@/components/site-nav";
import { Heatmap } from "@/components/heatmap";

export default async function DashboardPage() {
  const user = await ensureUser();
  if (!user) redirect("/");

  const today = todayInTZ(user.timezone);
  const oneYearAgo = addDays(today, -364);

  const [streakRow] = await db
    .select()
    .from(schema.streaks)
    .where(eq(schema.streaks.userId, user.id));

  const activity = await db
    .select()
    .from(schema.dailyActivity)
    .where(
      and(eq(schema.dailyActivity.userId, user.id), gte(schema.dailyActivity.date, oneYearAgo))
    );

  const [totals] = await db
    .select({
      totalSec: sql<number>`coalesce(sum(${schema.practiceSessions.durationSec}), 0)`,
      sessionCount: sql<number>`count(*)`,
    })
    .from(schema.practiceSessions)
    .where(eq(schema.practiceSessions.userId, user.id));

  const totalMin = Math.round((totals?.totalSec ?? 0) / 60);
  const currentStreak = streakRow?.currentStreak ?? 0;
  const bestStreak = streakRow?.bestStreak ?? 0;

  const activityByDate = new Map(activity.map((a) => [a.date, a]));

  const todayActivity = activityByDate.get(today);
  const minutesToday = todayActivity?.minutesPracticed ?? 0;
  const goalMet = todayActivity?.goalMet ?? false;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteNav trailing={<span className="text-[color:var(--text-muted)] text-sm">/ Tiến độ</span>} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-10 space-y-10">
        <section>
          <h1 className="headline text-4xl mb-1">Chào{user.name ? `, ${user.name}` : ""}</h1>
          <p className="text-[color:var(--text-muted)]">
            {goalMet
              ? `Đã đạt mục tiêu ${user.dailyGoalMinutes} phút hôm nay. Giỏi!`
              : `Hôm nay đã luyện ${minutesToday} / ${user.dailyGoalMinutes} phút.`}
          </p>
        </section>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Stat label="Streak hiện tại" value={currentStreak} suffix=" ngày" accent={currentStreak > 0} />
          <Stat label="Kỷ lục" value={bestStreak} suffix=" ngày" />
          <Stat label="Tổng phút" value={totalMin} />
          <Stat label="Số lần luyện" value={totals?.sessionCount ?? 0} />
        </section>

        <section>
          <h2 className="text-[21px] font-semibold mb-4">Hoạt động 365 ngày</h2>
          <Heatmap
            endDate={today}
            days={365}
            activity={Object.fromEntries(
              Array.from(activityByDate, ([date, a]) => [date, a.minutesPracticed])
            )}
          />
        </section>
      </main>
    </div>
  );
}

function Stat({
  label,
  value,
  suffix,
  accent,
}: {
  label: string;
  value: number;
  suffix?: string;
  accent?: boolean;
}) {
  return (
    <div className="card p-5">
      <div className="text-xs text-[color:var(--text-muted)] mb-1">{label}</div>
      <div
        className={`text-3xl font-semibold tabular-nums tracking-tight ${
          accent ? "text-[color:var(--accent)]" : ""
        }`}
      >
        {value}
        {suffix && <span className="text-base font-normal text-[color:var(--text-muted)]">{suffix}</span>}
      </div>
    </div>
  );
}
