import { getAuth } from '@clerk/express';
import { Router, type IRouter } from "express";
import { like, or, asc } from "drizzle-orm";
import { db, foodsTable } from "@workspace/db";
import {
  SearchFoodsQueryParams,
  CreateFoodBody,
  SearchFoodsResponse,
  ListFoodsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/foods/search", async (req, res): Promise<void> => {
  const parsed = SearchFoodsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { q } = parsed.data;
  const foods = await db
    .select()
    .from(foodsTable)
    .where(
      or(
        like(foodsTable.name, `%${q}%`),
        like(foodsTable.nameRo, `%${q}%`),
        like(foodsTable.brand, `%${q}%`)
      )
    )
    .orderBy(asc(foodsTable.name))
    .limit(50);
  res.json(SearchFoodsResponse.parse(foods));
});

router.get("/foods", async (_req, res): Promise<void> => {
  const foods = await db.select().from(foodsTable).orderBy(foodsTable.name);
  res.json(ListFoodsResponse.parse(foods));
});

router.post("/foods", async (req, res): Promise<void> => {
  const parsed = CreateFoodBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [food] = await db.insert(foodsTable).values(parsed.data).returning();
  res.status(201).json(food);
});

export default router;
