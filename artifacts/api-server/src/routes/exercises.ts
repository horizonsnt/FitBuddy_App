import { getAuth } from '@clerk/express';
import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, exercisesTable } from "@workspace/db";
import {
  ListExercisesQueryParams,
  LogExerciseBody,
  DeleteExerciseParams,
  ListExercisesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/exercises", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = ListExercisesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { date } = parsed.data;
  let query = db.select().from(exercisesTable).$dynamic();
  if (date) {
    query = query.where(and(eq(exercisesTable.userId, userId), eq(exercisesTable.date, date)));
  } else {
    query = query.where(eq(exercisesTable.userId, userId));
  }
  const exercises = await query.orderBy(exercisesTable.createdAt);
  res.json(ListExercisesResponse.parse(exercises));
});

router.post("/exercises", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = LogExerciseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [exercise] = await db.insert(exercisesTable).values({ ...parsed.data, userId: userId }).returning();
  res.status(201).json(exercise);
});

router.delete("/exercises/:id", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const paramsParsed = DeleteExerciseParams.safeParse({ id: parseInt(raw, 10) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }
  await db.delete(exercisesTable).where(and(eq(exercisesTable.id, paramsParsed.data.id), eq(exercisesTable.userId, userId)));
  res.sendStatus(204);
});

export default router;
