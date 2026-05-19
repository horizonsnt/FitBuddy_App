import { getAuth } from '@clerk/express';
import { Router, type IRouter } from "express";
import { desc, eq, and } from "drizzle-orm";
import { db, diaryEntriesTable, foodsTable, exercisesTable, weightLogsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/activity", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const limit = Math.min(parseInt((req.query as Record<string, string>).limit ?? "50", 10) || 50, 100);

  const [diaryRows, exerciseRows, weightRows] = await Promise.all([
    db
      .select({
        id: diaryEntriesTable.id,
        date: diaryEntriesTable.date,
        mealType: diaryEntriesTable.mealType,
        servings: diaryEntriesTable.servings,
        createdAt: diaryEntriesTable.createdAt,
        foodName: foodsTable.name,
        foodCalories: foodsTable.calories,
      })
      .from(diaryEntriesTable)
      .innerJoin(foodsTable, eq(diaryEntriesTable.foodId, foodsTable.id))
      .where(eq(diaryEntriesTable.userId, userId))
      .orderBy(desc(diaryEntriesTable.createdAt))
      .limit(limit),
    db
      .select()
      .from(exercisesTable)
      .where(eq(exercisesTable.userId, userId))
      .orderBy(desc(exercisesTable.createdAt))
      .limit(limit),
    db
      .select()
      .from(weightLogsTable)
      .where(and(eq(weightLogsTable.userId, userId)))
      .orderBy(desc(weightLogsTable.createdAt))
      .limit(limit),
  ]);

  const items: Array<{
    id: string;
    type: "diary" | "exercise" | "weight";
    title: string;
    subtitle: string;
    date: string;
    createdAt: string;
    sortKey: Date;
  }> = [];

  for (const row of diaryRows) {
    items.push({
      id: `diary-${row.id}`,
      type: "diary",
      title: row.foodName,
      subtitle: `${row.mealType} • ${Math.round(row.foodCalories * row.servings)} kcal`,
      date: row.date,
      createdAt: row.createdAt.toISOString(),
      sortKey: row.createdAt,
    });
  }

  for (const row of exerciseRows) {
    items.push({
      id: `exercise-${row.id}`,
      type: "exercise",
      title: row.name,
      subtitle: `${row.category} • ${row.durationMinutes} min • ${row.caloriesBurned} kcal burned`,
      date: row.date,
      createdAt: row.createdAt.toISOString(),
      sortKey: row.createdAt,
    });
  }

  for (const row of weightRows) {
    items.push({
      id: `weight-${row.id}`,
      type: "weight",
      title: `${row.weightLbs} lbs`,
      subtitle: `Weight logged`,
      date: row.date,
      createdAt: row.createdAt.toISOString(),
      sortKey: row.createdAt,
    });
  }

  items.sort((a, b) => b.sortKey.getTime() - a.sortKey.getTime());

  const result = items.slice(0, limit).map(({ sortKey: _sortKey, ...rest }) => rest);

  res.json(result);
});

export default router;
