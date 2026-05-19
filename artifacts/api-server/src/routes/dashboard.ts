import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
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
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;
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
  });
});

router.get("/dashboard/weekly", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;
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
