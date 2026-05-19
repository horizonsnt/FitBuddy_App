import { pgTable, serial, text, timestamp, unique } from "drizzle-orm/pg-core";

export const achievementsTable = pgTable(
  "achievements_unlocked",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    achievementKey: text("achievement_key").notNull(),
    unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("achievements_user_key_unique").on(t.userId, t.achievementKey)],
);

export type AchievementUnlocked = typeof achievementsTable.$inferSelect;
