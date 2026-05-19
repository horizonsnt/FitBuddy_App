import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessionsTable = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const usersTable = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  username: varchar("username").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),

  // Body profile (collected during onboarding after username)
  birthDate: date("birth_date"),
  sex: varchar("sex", { length: 16 }), // 'male' | 'female' | 'other'
  heightCm: numeric("height_cm", { precision: 5, scale: 1 }),
  activityLevel: varchar("activity_level", { length: 24 }), // 'sedentary' | 'light' | 'moderate' | 'very_active' | 'extra_active'
  goalType: varchar("goal_type", { length: 16 }), // 'lose' | 'maintain' | 'gain'
  profileCompleted: boolean("profile_completed").notNull().default(false),

  // Reminder preferences (client-side scheduler, browser notifications)
  remindersEnabled: boolean("reminders_enabled").notNull().default(false),
  reminderBreakfast: varchar("reminder_breakfast", { length: 5 }).default("08:00"),
  reminderLunch: varchar("reminder_lunch", { length: 5 }).default("13:00"),
  reminderDinner: varchar("reminder_dinner", { length: 5 }).default("19:00"),
  reminderDailyLog: boolean("reminder_daily_log").notNull().default(false),
  reminderWeeklyWeighIn: boolean("reminder_weekly_weigh_in").notNull().default(false),
  weighInDay: integer("weigh_in_day").default(1), // 0 = Sunday, 1 = Monday ...
  weighInTime: varchar("weigh_in_time", { length: 5 }).default("09:00"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type UpsertUser = typeof usersTable.$inferInsert;
export type User = typeof usersTable.$inferSelect;
