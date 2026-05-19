import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, goalsTable } from "@workspace/db";
import { UpdateGoalsBody, GetGoalsResponse, UpdateGoalsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/goals", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;
  let [goals] = await db.select().from(goalsTable).where(eq(goalsTable.userId, userId)).limit(1);
  if (!goals) {
    const [created] = await db
      .insert(goalsTable)
      .values({
        userId,
        calories: 2000,
        protein: 150,
        carbs: 200,
        fat: 65,
        activityLevel: "moderate",
      })
      .returning();
    goals = created;
  }
  res.json(GetGoalsResponse.parse(goals));
});

router.put("/goals", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = UpdateGoalsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.user.id;
  const [updated] = await db
    .insert(goalsTable)
    .values({ ...parsed.data, userId })
    .onConflictDoUpdate({ target: goalsTable.userId, set: parsed.data })
    .returning();
  res.json(UpdateGoalsResponse.parse(updated));
});

export default router;
