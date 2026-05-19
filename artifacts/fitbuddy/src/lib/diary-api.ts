import { API_BASE, authedFetch, type GetToken } from "@/lib/authed-fetch";

export type MealType = "breakfast" | "lunch" | "dinner" | "snacks";

export type DiaryRangeEntry = {
  id: number;
  date: string;
  mealType: MealType;
  servings: number;
  isPlan: boolean;
  food: {
    id: number;
    name: string;
    nameRo: string | null;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    servingSize: number;
    servingUnit: string;
  };
};

export async function getDiaryRange(from: string, to: string, getToken: GetToken) {
  const res = await authedFetch(
    `${API_BASE}/api/diary/range?from=${from}&to=${to}`,
    { method: "GET" },
    getToken,
  );
  if (!res.ok) throw new Error("Failed to load diary range");
  return (await res.json()) as { from: string; to: string; days: Record<string, DiaryRangeEntry[]> };
}

export async function copyDay(fromDate: string, toDate: string, asPlan: boolean, getToken: GetToken) {
  const res = await authedFetch(
    `${API_BASE}/api/diary/copy-day`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fromDate, toDate, asPlan }),
    },
    getToken,
  );
  if (!res.ok) throw new Error("Failed to copy day");
  return (await res.json()) as { copied: number };
}

export async function copyMeal(
  fromDate: string,
  fromMeal: MealType,
  toDate: string,
  toMeal: MealType,
  asPlan: boolean,
  getToken: GetToken,
) {
  const res = await authedFetch(
    `${API_BASE}/api/diary/copy-meal`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fromDate, fromMeal, toDate, toMeal, asPlan }),
    },
    getToken,
  );
  if (!res.ok) throw new Error("Failed to copy meal");
  return (await res.json()) as { copied: number };
}
