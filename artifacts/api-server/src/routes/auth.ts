import { Router, type IRouter } from "express";
import { getAuth, createClerkClient } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

const clerk = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
});

const USERNAME_RE = /^[a-zA-Z0-9_-]{3,30}$/;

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

export default router;
