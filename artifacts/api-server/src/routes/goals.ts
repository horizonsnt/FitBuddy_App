import { Router, type IRouter } from "express";
import { db, goalsTable } from "@workspace/db";
import { UpdateGoalsBody, GetGoalsResponse, UpdateGoalsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/goals", async (_req, res): Promise<void> => {
  let [goals] = await db.select().from(goalsTable).limit(1);
  if (!goals) {
    const [created] = await db
      .insert(goalsTable)
      .values({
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
  const parsed = UpdateGoalsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  let [existing] = await db.select().from(goalsTable).limit(1);
  if (!existing) {
    const [created] = await db.insert(goalsTable).values(parsed.data).returning();
    res.json(UpdateGoalsResponse.parse(created));
    return;
  }
  const [updated] = await db
    .update(goalsTable)
    .set(parsed.data)
    .returning();
  res.json(UpdateGoalsResponse.parse(updated));
});

export default router;
