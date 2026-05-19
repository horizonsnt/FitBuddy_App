import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, weightLogsTable } from "@workspace/db";
import {
  AddWeightLogBody,
  DeleteWeightLogParams,
  ListWeightLogsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/weight", async (_req, res): Promise<void> => {
  const logs = await db
    .select()
    .from(weightLogsTable)
    .orderBy(desc(weightLogsTable.date));
  res.json(ListWeightLogsResponse.parse(logs));
});

router.post("/weight", async (req, res): Promise<void> => {
  const parsed = AddWeightLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [log] = await db.insert(weightLogsTable).values(parsed.data).returning();
  res.status(201).json(log);
});

router.delete("/weight/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const paramsParsed = DeleteWeightLogParams.safeParse({ id: parseInt(raw, 10) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }
  await db.delete(weightLogsTable).where(eq(weightLogsTable.id, paramsParsed.data.id));
  res.sendStatus(204);
});

export default router;
