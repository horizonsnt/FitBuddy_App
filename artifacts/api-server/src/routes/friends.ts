import { getAuth } from '@clerk/express';
import { Router, type IRouter } from "express";
import { eq, or, and, ilike, ne } from "drizzle-orm";
import { db, usersTable, friendshipsTable, diaryEntriesTable, foodsTable, goalsTable } from "@workspace/db";

const router: IRouter = Router();

function displayName(user: { firstName: string | null; lastName: string | null; email: string | null }): string {
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return full || user.email || "FitBuddy User";
}

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

router.get("/friends/search", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const q = (req.query as Record<string, string>).q?.trim();
  if (!q || q.length < 2) { res.json([]); return; }

  const myId = userId;

  const existing = await db
    .select({ otherId: friendshipsTable.requesterId, otherId2: friendshipsTable.addresseeId })
    .from(friendshipsTable)
    .where(or(eq(friendshipsTable.requesterId, myId), eq(friendshipsTable.addresseeId, myId)));

  const excludeIds = new Set<string>([myId]);
  for (const row of existing) {
    excludeIds.add(row.otherId);
    excludeIds.add(row.otherId2);
  }

  const results = await db
    .select({ id: usersTable.id, firstName: usersTable.firstName, lastName: usersTable.lastName, email: usersTable.email, profileImageUrl: usersTable.profileImageUrl })
    .from(usersTable)
    .where(
      or(
        ilike(usersTable.email, `%${q}%`),
        ilike(usersTable.firstName, `%${q}%`),
        ilike(usersTable.lastName, `%${q}%`),
      )
    )
    .limit(20);

  const filtered = results
    .filter(u => !excludeIds.has(u.id))
    .map(u => ({ id: u.id, displayName: displayName(u), profileImageUrl: u.profileImageUrl }));

  res.json(filtered);
});

router.get("/friends/requests", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const myId = userId;

  const rows = await db
    .select({
      id: friendshipsTable.id,
      requesterId: friendshipsTable.requesterId,
      addresseeId: friendshipsTable.addresseeId,
      status: friendshipsTable.status,
      createdAt: friendshipsTable.createdAt,
      rFirstName: usersTable.firstName,
      rLastName: usersTable.lastName,
      rEmail: usersTable.email,
      rProfileImageUrl: usersTable.profileImageUrl,
    })
    .from(friendshipsTable)
    .innerJoin(usersTable, eq(friendshipsTable.requesterId, usersTable.id))
    .where(and(eq(friendshipsTable.addresseeId, myId), eq(friendshipsTable.status, "pending")));

  res.json(rows.map(r => ({
    id: r.id,
    requesterId: r.requesterId,
    addresseeId: r.addresseeId,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    requester: { id: r.requesterId, displayName: displayName({ firstName: r.rFirstName, lastName: r.rLastName, email: r.rEmail }), profileImageUrl: r.rProfileImageUrl },
  })));
});

router.patch("/friends/requests/:id", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const myId = userId;
  const id = parseInt(req.params.id as string, 10);
  const { action } = req.body as { action: string };

  if (!["accept", "reject"].includes(action)) {
    res.status(400).json({ error: "action must be accept or reject" });
    return;
  }

  const [row] = await db
    .select()
    .from(friendshipsTable)
    .where(and(eq(friendshipsTable.id, id), eq(friendshipsTable.addresseeId, myId)));

  if (!row) { res.status(404).json({ error: "Request not found" }); return; }

  const [updated] = await db
    .update(friendshipsTable)
    .set({ status: action === "accept" ? "accepted" : "rejected" })
    .where(eq(friendshipsTable.id, id))
    .returning();

  res.json({ id: updated.id, requesterId: updated.requesterId, addresseeId: updated.addresseeId, status: updated.status, createdAt: updated.createdAt.toISOString() });
});

router.post("/friends", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const myId = userId;
  const { userId: targetUserId } = req.body as { userId: string };

  if (!targetUserId || targetUserId === myId) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }

  const existing = await db
    .select()
    .from(friendshipsTable)
    .where(or(
      and(eq(friendshipsTable.requesterId, myId), eq(friendshipsTable.addresseeId, targetUserId)),
      and(eq(friendshipsTable.requesterId, targetUserId), eq(friendshipsTable.addresseeId, myId)),
    ));

  if (existing.length > 0) {
    res.status(409).json({ error: "Friend request already exists or already friends" });
    return;
  }

  const [row] = await db
    .insert(friendshipsTable)
    .values({ requesterId: myId, addresseeId: targetUserId, status: "pending" })
    .returning();

  res.status(201).json({ id: row.id, requesterId: row.requesterId, addresseeId: row.addresseeId, status: row.status, createdAt: row.createdAt.toISOString() });
});

router.get("/friends", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const myId = userId;
  const today = getTodayDate();

  const friendships = await db
    .select()
    .from(friendshipsTable)
    .where(and(
      or(eq(friendshipsTable.requesterId, myId), eq(friendshipsTable.addresseeId, myId)),
      eq(friendshipsTable.status, "accepted"),
    ));

  const results = await Promise.all(
    friendships.map(async (f) => {
      const friendId = f.requesterId === myId ? f.addresseeId : f.requesterId;
      const [friendUser] = await db.select().from(usersTable).where(eq(usersTable.id, friendId));
      if (!friendUser) return null;

      const diaryEntries = await db
        .select({ servings: diaryEntriesTable.servings, calories: foodsTable.calories })
        .from(diaryEntriesTable)
        .innerJoin(foodsTable, eq(diaryEntriesTable.foodId, foodsTable.id))
        .where(and(eq(diaryEntriesTable.userId, friendId), eq(diaryEntriesTable.date, today)));

      const todayCalories = diaryEntries.reduce((sum, e) => sum + e.calories * e.servings, 0);
      const [goals] = await db.select().from(goalsTable).where(eq(goalsTable.userId, friendId)).limit(1);

      return {
        id: friendUser.id,
        displayName: displayName(friendUser),
        profileImageUrl: friendUser.profileImageUrl,
        friendshipId: f.id,
        todayCalories: Math.round(todayCalories),
        todayCaloriesGoal: goals?.calories ?? null,
      };
    })
  );

  res.json(results.filter(Boolean));
});

router.delete("/friends/:id", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const myId = userId;
  const friendId = req.params.id as string;

  await db
    .delete(friendshipsTable)
    .where(or(
      and(eq(friendshipsTable.requesterId, myId), eq(friendshipsTable.addresseeId, friendId)),
      and(eq(friendshipsTable.requesterId, friendId), eq(friendshipsTable.addresseeId, myId)),
    ));

  res.sendStatus(204);
});

export default router;
