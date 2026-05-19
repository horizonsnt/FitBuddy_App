import { getAuth } from "@clerk/express";
import { Router, type IRouter } from "express";
import { eq, and, gt, sql } from "drizzle-orm";
import {
  db,
  diaryEntriesTable,
  exercisesTable,
  weightLogsTable,
  goalsTable,
  achievementsTable,
} from "@workspace/db";

const router: IRouter = Router();

export type AchievementKey =
  | "first_meal"
  | "first_workout"
  | "first_weight"
  | "ten_workouts"
  | "fifty_foods"
  | "hundred_foods"
  | "seven_day_streak"
  | "meal_planner"
  | "weight_goal_hit";

type Stats = {
  totalDiary: number;
  totalExercise: number;
  totalWeight: number;
  hasPlan: boolean;
  streak: number;
  latestWeight: number | null;
  weightGoal: number | null;
};

async function gatherStats(userId: string): Promise<Stats> {
  const [diaryCount] = await db
    .select({ c: sql<number>`cast(count(*) as int)` })
    .from(diaryEntriesTable)
    .where(and(eq(diaryEntriesTable.userId, userId), eq(diaryEntriesTable.isPlan, false)));

  const [exerciseCount] = await db
    .select({ c: sql<number>`cast(count(*) as int)` })
    .from(exercisesTable)
    .where(eq(exercisesTable.userId, userId));

  const [weightCount] = await db
    .select({ c: sql<number>`cast(count(*) as int)` })
    .from(weightLogsTable)
    .where(eq(weightLogsTable.userId, userId));

  const localToday = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();
  const today = localToday;
  // Any future-dated diary entry counts as a planned meal
  const [planCount] = await db
    .select({ c: sql<number>`cast(count(*) as int)` })
    .from(diaryEntriesTable)
    .where(
      and(
        eq(diaryEntriesTable.userId, userId),
        gt(diaryEntriesTable.date, today),
      ),
    );

  // Streak: count distinct dates with diary entries, ending today, consecutive
  const distinctDates = await db
    .selectDistinct({ date: diaryEntriesTable.date })
    .from(diaryEntriesTable)
    .where(and(eq(diaryEntriesTable.userId, userId), eq(diaryEntriesTable.isPlan, false)));
  const dateSet = new Set(distinctDates.map((r) => r.date));
  let streak = 0;
  const cursor = new Date();
  // count up to 60 days back, using local-date comparison to match how
  // the frontend stores diary `date` strings.
  for (let i = 0; i < 60; i++) {
    const d = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    if (dateSet.has(d)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  const latestWeightRows = await db
    .select()
    .from(weightLogsTable)
    .where(eq(weightLogsTable.userId, userId))
    .orderBy(sql`${weightLogsTable.date} desc`)
    .limit(1);
  const latestWeight = latestWeightRows[0]?.weightLbs ?? null;

  const [g] = await db.select().from(goalsTable).where(eq(goalsTable.userId, userId));
  const weightGoal = g?.weightGoalLbs ?? null;

  return {
    totalDiary: diaryCount?.c ?? 0,
    totalExercise: exerciseCount?.c ?? 0,
    totalWeight: weightCount?.c ?? 0,
    hasPlan: (planCount?.c ?? 0) > 0,
    streak,
    latestWeight,
    weightGoal,
  };
}

function evaluate(stats: Stats): AchievementKey[] {
  const out: AchievementKey[] = [];
  if (stats.totalDiary >= 1) out.push("first_meal");
  if (stats.totalExercise >= 1) out.push("first_workout");
  if (stats.totalWeight >= 1) out.push("first_weight");
  if (stats.totalExercise >= 10) out.push("ten_workouts");
  if (stats.totalDiary >= 50) out.push("fifty_foods");
  if (stats.totalDiary >= 100) out.push("hundred_foods");
  if (stats.streak >= 7) out.push("seven_day_streak");
  if (stats.hasPlan) out.push("meal_planner");
  if (
    stats.latestWeight !== null &&
    stats.weightGoal !== null &&
    Math.abs(stats.latestWeight - stats.weightGoal) <= 1
  ) {
    out.push("weight_goal_hit");
  }
  return out;
}

router.get("/achievements", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const stats = await gatherStats(userId);
  const currentlyQualified = evaluate(stats);

  // Persist any newly qualified ones to record timestamps (idempotent).
  if (currentlyQualified.length > 0) {
    await db
      .insert(achievementsTable)
      .values(currentlyQualified.map((k) => ({ userId, achievementKey: k })))
      .onConflictDoNothing();
  }

  const stored = await db
    .select()
    .from(achievementsTable)
    .where(eq(achievementsTable.userId, userId));
  const tsByKey = new Map(stored.map((r) => [r.achievementKey, r.unlockedAt]));
  // Once unlocked, an achievement stays unlocked even if current stats no
  // longer qualify (e.g. a broken streak does not revoke "Week Warrior").
  const unlocked = new Set<AchievementKey>([
    ...currentlyQualified,
    ...stored.map((r) => r.achievementKey as AchievementKey),
  ]);

  const ALL: AchievementKey[] = [
    "first_meal",
    "first_workout",
    "first_weight",
    "seven_day_streak",
    "ten_workouts",
    "fifty_foods",
    "hundred_foods",
    "meal_planner",
    "weight_goal_hit",
  ];

  res.json({
    stats,
    achievements: ALL.map((key) => ({
      key,
      unlocked: unlocked.has(key),
      unlockedAt: tsByKey.get(key) ?? null,
    })),
  });
});

export default router;
