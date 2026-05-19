import { getAuth } from '@clerk/express';
import { Router, type IRouter } from "express";
import { eq, and, desc, asc } from "drizzle-orm";
import { db, diaryEntriesTable, foodsTable, exercisesTable, weightLogsTable, goalsTable } from "@workspace/db";
import { GetDashboardSummaryQueryParams, GetWeeklyReportQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = GetDashboardSummaryQueryParams.safeParse(req.query);
  const date = (parsed.success && parsed.data.date) ? parsed.data.date : getTodayDate();

  const [goals] = await db.select().from(goalsTable).where(eq(goalsTable.userId, userId)).limit(1);
  const calorieGoal = goals?.calories ?? 2000;
  const proteinGoal = goals?.protein ?? 150;
  const carbsGoal = goals?.carbs ?? 200;
  const fatGoal = goals?.fat ?? 65;

  const diaryEntries = await db
    .select({
      servings: diaryEntriesTable.servings,
      calories: foodsTable.calories,
      protein: foodsTable.protein,
      carbs: foodsTable.carbs,
      fat: foodsTable.fat,
    })
    .from(diaryEntriesTable)
    .innerJoin(foodsTable, eq(diaryEntriesTable.foodId, foodsTable.id))
    .where(and(eq(diaryEntriesTable.userId, userId), eq(diaryEntriesTable.date, date)));

  let caloriesConsumed = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const e of diaryEntries) {
    caloriesConsumed += e.calories * e.servings;
    protein += e.protein * e.servings;
    carbs += e.carbs * e.servings;
    fat += e.fat * e.servings;
  }

  const exercises = await db
    .select({ caloriesBurned: exercisesTable.caloriesBurned })
    .from(exercisesTable)
    .where(and(eq(exercisesTable.userId, userId), eq(exercisesTable.date, date)));

  const caloriesBurned = exercises.reduce((sum, e) => sum + e.caloriesBurned, 0);
  const exerciseCount = exercises.length;

  const [latestWeight] = await db
    .select({ weightLbs: weightLogsTable.weightLbs })
    .from(weightLogsTable)
    .where(eq(weightLogsTable.userId, userId))
    .orderBy(desc(weightLogsTable.date))
    .limit(1);

  const allDiaryDates = await db
    .selectDistinct({ date: diaryEntriesTable.date })
    .from(diaryEntriesTable)
    .where(eq(diaryEntriesTable.userId, userId))
    .orderBy(asc(diaryEntriesTable.date));

  const dateSet = new Set(allDiaryDates.map((r) => r.date));

  function calcStreak(targetDate: string): { current: number; longest: number } {
    const allDates = Array.from(dateSet).sort().reverse();
    if (allDates.length === 0) return { current: 0, longest: 0 };

    let current = 0;
    let d = new Date(targetDate);
    while (true) {
      const ds = d.toISOString().split("T")[0];
      if (dateSet.has(ds)) {
        current++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }

    let longest = 0;
    let run = 0;
    const sorted = Array.from(dateSet).sort();
    for (let i = 0; i < sorted.length; i++) {
      if (i === 0) {
        run = 1;
      } else {
        const prev = new Date(sorted[i - 1]);
        prev.setDate(prev.getDate() + 1);
        if (prev.toISOString().split("T")[0] === sorted[i]) {
          run++;
        } else {
          run = 1;
        }
      }
      if (run > longest) longest = run;
    }

    return { current, longest };
  }

  const { current: currentStreak, longest: longestStreak } = calcStreak(date);

  const round = (n: number) => Math.round(n * 10) / 10;

  res.json({
    date,
    caloriesConsumed: round(caloriesConsumed),
    caloriesBurned,
    caloriesGoal: calorieGoal,
    caloriesRemaining: round(calorieGoal - caloriesConsumed + caloriesBurned),
    protein: round(protein),
    carbs: round(carbs),
    fat: round(fat),
    proteinGoal,
    carbsGoal,
    fatGoal,
    waterGlasses: 0,
    exerciseCount,
    currentWeight: latestWeight?.weightLbs ?? null,
    currentStreak,
    longestStreak,
  });
});

router.get("/dashboard/weekly", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = GetWeeklyReportQueryParams.safeParse(req.query);
  const startDate = (parsed.success && parsed.data.startDate) ? parsed.data.startDate : addDays(getTodayDate(), -6);

  const [goals] = await db.select().from(goalsTable).where(eq(goalsTable.userId, userId)).limit(1);
  const calorieGoal = goals?.calories ?? 2000;

  const results = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(startDate, i);

    const entries = await db
      .select({
        servings: diaryEntriesTable.servings,
        calories: foodsTable.calories,
        protein: foodsTable.protein,
        carbs: foodsTable.carbs,
        fat: foodsTable.fat,
      })
      .from(diaryEntriesTable)
      .innerJoin(foodsTable, eq(diaryEntriesTable.foodId, foodsTable.id))
      .where(and(eq(diaryEntriesTable.userId, userId), eq(diaryEntriesTable.date, date)));

    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    for (const e of entries) {
      calories += e.calories * e.servings;
      protein += e.protein * e.servings;
      carbs += e.carbs * e.servings;
      fat += e.fat * e.servings;
    }

    results.push({
      date,
      calories: Math.round(calories * 10) / 10,
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      caloriesGoal: calorieGoal,
    });
  }

  res.json(results);
});

export default router;
