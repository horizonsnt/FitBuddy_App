import { getAuth } from "@clerk/express";
import { Router, type IRouter } from "express";
import { eq, and, asc } from "drizzle-orm";
import { z } from "zod/v4";
import { db, foodsTable, foodFavoritesTable } from "@workspace/db";

const router: IRouter = Router();

const IdParam = z.object({ id: z.coerce.number().int().positive() });

router.get("/foods/favorites", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const rows = await db
    .select({ food: foodsTable })
    .from(foodFavoritesTable)
    .innerJoin(foodsTable, eq(foodFavoritesTable.foodId, foodsTable.id))
    .where(eq(foodFavoritesTable.userId, userId))
    .orderBy(asc(foodsTable.name));
  res.json(rows.map((r) => r.food));
});

router.post("/foods/:id/favorite", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = IdParam.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [food] = await db.select().from(foodsTable).where(eq(foodsTable.id, parsed.data.id));
  if (!food) {
    res.status(404).json({ error: "Food not found" });
    return;
  }
  await db
    .insert(foodFavoritesTable)
    .values({ userId, foodId: parsed.data.id })
    .onConflictDoNothing();
  res.status(201).json({ ok: true });
});

router.delete("/foods/:id/favorite", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = IdParam.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  await db
    .delete(foodFavoritesTable)
    .where(and(eq(foodFavoritesTable.userId, userId), eq(foodFavoritesTable.foodId, parsed.data.id)));
  res.sendStatus(204);
});

export default router;
