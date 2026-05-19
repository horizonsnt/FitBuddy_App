import { getAuth } from '@clerk/express';
import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, diaryEntriesTable, foodsTable } from "@workspace/db";
import {
  GetDiaryQueryParams,
  AddDiaryEntryBody,
  DeleteDiaryEntryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/diary", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = GetDiaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { date } = parsed.data;

  const entries = await db
    .select({
      id: diaryEntriesTable.id,
      date: diaryEntriesTable.date,
      mealType: diaryEntriesTable.mealType,
      servings: diaryEntriesTable.servings,
      food: {
        id: foodsTable.id,
        name: foodsTable.name,
        brand: foodsTable.brand,
        calories: foodsTable.calories,
        protein: foodsTable.protein,
        carbs: foodsTable.carbs,
        fat: foodsTable.fat,
        fiber: foodsTable.fiber,
        sugar: foodsTable.sugar,
        sodium: foodsTable.sodium,
        servingSize: foodsTable.servingSize,
        servingUnit: foodsTable.servingUnit,
      },
    })
    .from(diaryEntriesTable)
    .innerJoin(foodsTable, eq(diaryEntriesTable.foodId, foodsTable.id))
    .where(and(eq(diaryEntriesTable.userId, userId), eq(diaryEntriesTable.date, date)))
    .orderBy(diaryEntriesTable.id);

  const grouped: Record<string, typeof entries> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: [],
  };
  let totalCalories = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  let totalFiber = 0;
  let totalSugar = 0;
  let totalSodium = 0;

  for (const entry of entries) {
    const mult = entry.servings;
    const enriched = {
      ...entry,
      calories: entry.food.calories * mult,
      protein: entry.food.protein * mult,
      carbs: entry.food.carbs * mult,
      fat: entry.food.fat * mult,
    };
    grouped[entry.mealType]?.push(enriched as typeof entries[0]);
    totalCalories += entry.food.calories * mult;
    totalProtein += entry.food.protein * mult;
    totalCarbs += entry.food.carbs * mult;
    totalFat += entry.food.fat * mult;
    totalFiber += (entry.food.fiber ?? 0) * mult;
    totalSugar += (entry.food.sugar ?? 0) * mult;
    totalSodium += (entry.food.sodium ?? 0) * mult;
  }

  res.json({
    date,
    entries: grouped,
    totals: {
      calories: Math.round(totalCalories * 10) / 10,
      protein: Math.round(totalProtein * 10) / 10,
      carbs: Math.round(totalCarbs * 10) / 10,
      fat: Math.round(totalFat * 10) / 10,
      fiber: Math.round(totalFiber * 10) / 10,
      sugar: Math.round(totalSugar * 10) / 10,
      sodium: Math.round(totalSodium * 10) / 10,
    },
  });
});

router.post("/diary/entries", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = AddDiaryEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [food] = await db
    .select()
    .from(foodsTable)
    .where(eq(foodsTable.id, parsed.data.foodId));
  if (!food) {
    res.status(404).json({ error: "Food not found" });
    return;
  }

  const [entry] = await db
    .insert(diaryEntriesTable)
    .values({ ...parsed.data, userId: userId })
    .returning();

  const mult = entry.servings;
  res.status(201).json({
    id: entry.id,
    date: entry.date,
    mealType: entry.mealType,
    servings: entry.servings,
    food,
    calories: food.calories * mult,
    protein: food.protein * mult,
    carbs: food.carbs * mult,
    fat: food.fat * mult,
  });
});

router.delete("/diary/entries/:id", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const paramsParsed = DeleteDiaryEntryParams.safeParse({ id: parseInt(raw, 10) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }
  await db
    .delete(diaryEntriesTable)
    .where(and(eq(diaryEntriesTable.id, paramsParsed.data.id), eq(diaryEntriesTable.userId, userId)));
  res.sendStatus(204);
});

export default router;
