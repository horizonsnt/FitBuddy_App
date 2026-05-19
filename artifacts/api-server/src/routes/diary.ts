import { getAuth } from '@clerk/express';
import { Router, type IRouter } from "express";
import { eq, and, gte, lte } from "drizzle-orm";
import { z } from "zod/v4";
import { db, diaryEntriesTable, foodsTable } from "@workspace/db";
import {
  GetDiaryQueryParams,
  AddDiaryEntryBody,
  DeleteDiaryEntryParams,
} from "@workspace/api-zod";

const DateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const MealType = z.enum(["breakfast", "lunch", "dinner", "snacks"]);
const CopyDayBody = z.object({
  fromDate: DateStr,
  toDate: DateStr,
  asPlan: z.boolean().optional().default(false),
});
const CopyMealBody = z.object({
  fromDate: DateStr,
  fromMeal: MealType,
  toDate: DateStr,
  toMeal: MealType,
  asPlan: z.boolean().optional().default(false),
});
const RangeQuery = z.object({ from: DateStr, to: DateStr });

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

router.get("/diary/range", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = RangeQuery.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { from, to } = parsed.data;

  const rows = await db
    .select({
      id: diaryEntriesTable.id,
      date: diaryEntriesTable.date,
      mealType: diaryEntriesTable.mealType,
      servings: diaryEntriesTable.servings,
      isPlan: diaryEntriesTable.isPlan,
      food: {
        id: foodsTable.id,
        name: foodsTable.name,
        nameRo: foodsTable.nameRo,
        calories: foodsTable.calories,
        protein: foodsTable.protein,
        carbs: foodsTable.carbs,
        fat: foodsTable.fat,
        servingSize: foodsTable.servingSize,
        servingUnit: foodsTable.servingUnit,
      },
    })
    .from(diaryEntriesTable)
    .innerJoin(foodsTable, eq(diaryEntriesTable.foodId, foodsTable.id))
    .where(
      and(
        eq(diaryEntriesTable.userId, userId),
        gte(diaryEntriesTable.date, from),
        lte(diaryEntriesTable.date, to),
      ),
    )
    .orderBy(diaryEntriesTable.date, diaryEntriesTable.id);

  const days: Record<string, typeof rows> = {};
  for (const r of rows) {
    (days[r.date] ||= []).push(r);
  }
  res.json({ from, to, days });
});

router.post("/diary/copy-day", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = CopyDayBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { fromDate, toDate, asPlan } = parsed.data;
  const source = await db
    .select()
    .from(diaryEntriesTable)
    .where(and(eq(diaryEntriesTable.userId, userId), eq(diaryEntriesTable.date, fromDate)));
  if (source.length === 0) {
    res.json({ copied: 0 });
    return;
  }
  const inserted = await db
    .insert(diaryEntriesTable)
    .values(
      source.map((s) => ({
        userId,
        date: toDate,
        mealType: s.mealType,
        foodId: s.foodId,
        servings: s.servings,
        isPlan: asPlan,
      })),
    )
    .returning({ id: diaryEntriesTable.id });
  res.json({ copied: inserted.length });
});

router.post("/diary/copy-meal", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = CopyMealBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { fromDate, fromMeal, toDate, toMeal, asPlan } = parsed.data;
  const source = await db
    .select()
    .from(diaryEntriesTable)
    .where(
      and(
        eq(diaryEntriesTable.userId, userId),
        eq(diaryEntriesTable.date, fromDate),
        eq(diaryEntriesTable.mealType, fromMeal),
      ),
    );
  if (source.length === 0) {
    res.json({ copied: 0 });
    return;
  }
  const inserted = await db
    .insert(diaryEntriesTable)
    .values(
      source.map((s) => ({
        userId,
        date: toDate,
        mealType: toMeal,
        foodId: s.foodId,
        servings: s.servings,
        isPlan: asPlan,
      })),
    )
    .returning({ id: diaryEntriesTable.id });
  res.json({ copied: inserted.length });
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
