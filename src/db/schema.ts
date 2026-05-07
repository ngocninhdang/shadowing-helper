import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(), // Clerk user id
  email: text("email"),
  name: text("name"),
  timezone: text("timezone").notNull().default("UTC"),
  dailyGoalMinutes: integer("daily_goal_minutes").notNull().default(10),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const practiceSessions = sqliteTable("practice_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  lessonYoutubeId: text("lesson_youtube_id").notNull(),
  durationSec: integer("duration_sec").notNull(),
  startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
});

export const dailyActivity = sqliteTable(
  "daily_activity",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // YYYY-MM-DD in user's local timezone
    date: text("date").notNull(),
    minutesPracticed: integer("minutes_practiced").notNull().default(0),
    sessionsCount: integer("sessions_count").notNull().default(0),
    goalMet: integer("goal_met", { mode: "boolean" }).notNull().default(false),
  },
  (t) => ({ pk: primaryKey({ columns: [t.userId, t.date] }) })
);

export const streaks = sqliteTable("streaks", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  currentStreak: integer("current_streak").notNull().default(0),
  bestStreak: integer("best_streak").notNull().default(0),
  lastActiveDate: text("last_active_date"), // YYYY-MM-DD
});
