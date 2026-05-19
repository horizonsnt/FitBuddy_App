const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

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

export async function getDiaryRange(from: string, to: string) {
  const res = await fetch(`${API_BASE}/api/diary/range?from=${from}&to=${to}`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to load diary range");
  return (await res.json()) as { from: string; to: string; days: Record<string, DiaryRangeEntry[]> };
}

export async function copyDay(fromDate: string, toDate: string, asPlan = false) {
  const res = await fetch(`${API_BASE}/api/diary/copy-day`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fromDate, toDate, asPlan }),
  });
  if (!res.ok) throw new Error("Failed to copy day");
  return (await res.json()) as { copied: number };
}

export async function copyMeal(
  fromDate: string,
  fromMeal: MealType,
  toDate: string,
  toMeal: MealType,
  asPlan = false,
) {
  const res = await fetch(`${API_BASE}/api/diary/copy-meal`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fromDate, fromMeal, toDate, toMeal, asPlan }),
  });
  if (!res.ok) throw new Error("Failed to copy meal");
  return (await res.json()) as { copied: number };
}
