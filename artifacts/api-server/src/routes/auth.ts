import { Router, type IRouter } from "express";
import { getAuth, createClerkClient } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

const clerk = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
});

const USERNAME_RE = /^[a-zA-Z0-9_-]{3,30}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const VALID_SEX = new Set(["male", "female", "other"]);
const VALID_ACTIVITY = new Set([
  "sedentary",
  "light",
  "moderate",
  "very_active",
  "extra_active",
]);
const VALID_GOAL = new Set(["lose", "maintain", "gain"]);

router.get("/auth/user", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.json(null);
    return;
  }

  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (existing) {
    res.json(existing);
    return;
  }

  try {
    const clerkUser = await clerk.users.getUser(userId);
    const email = clerkUser.emailAddresses[0]?.emailAddress ?? null;

    // If a stale row exists with this email but a different id (e.g. from a
    // previous auth system before the Clerk migration), remove it so the
    // unique email constraint doesn't block provisioning.
    if (email) {
      await db.execute(
        sql`DELETE FROM users WHERE email = ${email} AND id <> ${userId}`,
      );
    }

    const [created] = await db
      .insert(usersTable)
      .values({
        id: userId,
        email,
        firstName: clerkUser.firstName ?? null,
        lastName: clerkUser.lastName ?? null,
        profileImageUrl: clerkUser.imageUrl ?? null,
      })
      .onConflictDoUpdate({
        target: usersTable.id,
        set: {
          email,
          firstName: clerkUser.firstName ?? null,
          lastName: clerkUser.lastName ?? null,
          profileImageUrl: clerkUser.imageUrl ?? null,
          updatedAt: new Date(),
        },
      })
      .returning();
    res.json(created);
  } catch (err) {
    req.log.error({ err }, "Failed to provision user");
    res.status(500).json({ error: "Failed to provision user" });
  }
});

router.post("/auth/username", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const raw = (req.body as { username?: unknown })?.username;
  if (typeof raw !== "string") {
    res.status(400).json({ error: "invalid", message: "Username is required." });
    return;
  }
  const candidate = raw.trim();
  if (!USERNAME_RE.test(candidate)) {
    res.status(400).json({ error: "invalid", message: "Username must be 3–30 characters and contain only letters, numbers, dashes, or underscores." });
    return;
  }

  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.username, candidate))
    .limit(1);

  if (existing && existing.id !== userId) {
    res.status(409).json({ error: "taken", message: "That username is already taken." });
    return;
  }

  try {
    const [updated] = await db
      .update(usersTable)
      .set({ username: candidate, updatedAt: new Date() })
      .where(eq(usersTable.id, userId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "not_found", message: "User not provisioned yet." });
      return;
    }

    res.json(updated);
  } catch (err) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === "23505") {
      res.status(409).json({ error: "taken", message: "That username is already taken." });
      return;
    }
    req.log.error({ err }, "Failed to set username");
    res.status(500).json({ error: "internal", message: "Could not save username." });
  }
});

router.post("/auth/profile", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const birthDate = typeof body.birthDate === "string" ? body.birthDate.trim() : "";
  const sex = typeof body.sex === "string" ? body.sex.trim() : "";
  const heightCmRaw = body.heightCm;
  const activityLevel = typeof body.activityLevel === "string" ? body.activityLevel.trim() : "";
  const goalType = typeof body.goalType === "string" ? body.goalType.trim() : "";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    res.status(400).json({ error: "invalid", field: "birthDate", message: "Invalid birth date." });
    return;
  }
  const [byStr, bmStr, bdStr] = birthDate.split("-");
  const by = Number(byStr);
  const bm = Number(bmStr);
  const bd = Number(bdStr);
  const birthDateObj = new Date(Date.UTC(by, bm - 1, bd));
  // Reject auto-normalized dates like 2024-02-31 -> 2024-03-02
  if (
    Number.isNaN(birthDateObj.getTime()) ||
    birthDateObj.getUTCFullYear() !== by ||
    birthDateObj.getUTCMonth() !== bm - 1 ||
    birthDateObj.getUTCDate() !== bd
  ) {
    res.status(400).json({ error: "invalid", field: "birthDate", message: "Invalid birth date." });
    return;
  }
  const now = new Date();
  const age = (now.getTime() - birthDateObj.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  if (age < 10 || age > 120) {
    res.status(400).json({ error: "invalid", field: "birthDate", message: "Age must be between 10 and 120 years." });
    return;
  }

  if (!VALID_SEX.has(sex)) {
    res.status(400).json({ error: "invalid", field: "sex", message: "Invalid sex value." });
    return;
  }

  const heightCm = typeof heightCmRaw === "number" ? heightCmRaw : Number(heightCmRaw);
  if (!Number.isFinite(heightCm) || heightCm < 50 || heightCm > 260) {
    res.status(400).json({ error: "invalid", field: "heightCm", message: "Height must be between 50 and 260 cm." });
    return;
  }

  if (!VALID_ACTIVITY.has(activityLevel)) {
    res.status(400).json({ error: "invalid", field: "activityLevel", message: "Invalid activity level." });
    return;
  }

  if (!VALID_GOAL.has(goalType)) {
    res.status(400).json({ error: "invalid", field: "goalType", message: "Invalid goal type." });
    return;
  }

  try {
    const [updated] = await db
      .update(usersTable)
      .set({
        birthDate,
        sex,
        heightCm: String(heightCm),
        activityLevel,
        goalType,
        profileCompleted: true,
        updatedAt: new Date(),
      })
      .where(eq(usersTable.id, userId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "not_found", message: "User not provisioned yet." });
      return;
    }

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to save profile");
    res.status(500).json({ error: "internal", message: "Could not save profile." });
  }
});

router.patch("/auth/reminders", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const update: Record<string, unknown> = { updatedAt: new Date() };

  const setBool = (key: string, dbKey: string) => {
    if (typeof body[key] === "boolean") update[dbKey] = body[key];
  };
  const setTime = (key: string, dbKey: string) => {
    if (typeof body[key] === "string") {
      const v = (body[key] as string).trim();
      if (!TIME_RE.test(v)) {
        throw Object.assign(new Error("invalid time"), { field: key });
      }
      update[dbKey] = v;
    }
  };

  try {
    setBool("remindersEnabled", "remindersEnabled");
    setTime("reminderBreakfast", "reminderBreakfast");
    setTime("reminderLunch", "reminderLunch");
    setTime("reminderDinner", "reminderDinner");
    setBool("reminderDailyLog", "reminderDailyLog");
    setBool("reminderWeeklyWeighIn", "reminderWeeklyWeighIn");
    if (typeof body.weighInDay === "number") {
      if (body.weighInDay < 0 || body.weighInDay > 6 || !Number.isInteger(body.weighInDay)) {
        res.status(400).json({ error: "invalid", field: "weighInDay" });
        return;
      }
      update.weighInDay = body.weighInDay;
    }
    setTime("weighInTime", "weighInTime");
  } catch (e) {
    const err = e as { field?: string };
    res.status(400).json({ error: "invalid", field: err.field, message: "Invalid time format. Use HH:MM." });
    return;
  }

  try {
    const [updated] = await db
      .update(usersTable)
      .set(update)
      .where(eq(usersTable.id, userId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to save reminder settings");
    res.status(500).json({ error: "internal", message: "Could not save reminder settings." });
  }
});

export default router;
