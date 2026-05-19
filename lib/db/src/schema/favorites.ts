import { pgTable, serial, text, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { foodsTable } from "./foods";

export const foodFavoritesTable = pgTable(
  "food_favorites",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    foodId: integer("food_id")
      .notNull()
      .references(() => foodsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("food_favorites_user_food_unique").on(t.userId, t.foodId)],
);

export type FoodFavorite = typeof foodFavoritesTable.$inferSelect;
