import type { CurrentUser, Sex, ActivityLevel, GoalType } from "@/hooks/use-current-user";

const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very_active: 1.725,
  extra_active: 1.9,
};

const GOAL_DELTA: Record<GoalType, number> = {
  lose: -500,
  maintain: 0,
  gain: 400,
};

const MACRO_SPLIT: Record<GoalType, { protein: number; carbs: number; fat: number }> = {
  lose: { protein: 0.35, carbs: 0.35, fat: 0.3 },
  maintain: { protein: 0.25, carbs: 0.5, fat: 0.25 },
  gain: { protein: 0.3, carbs: 0.5, fat: 0.2 },
};

function ageFromBirth(birthDate: string): number {
  const b = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

export type SmartMacroResult = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  bmr: number;
  tdee: number;
};

/**
 * Mifflin-St Jeor BMR × activity factor × goal adjustment.
 * Requires a fully completed profile; returns null otherwise.
 * Assumes a default weight of 70kg (since user weight isn't part of profile yet)
 * unless `weightKg` is provided.
 */
export function computeSmartMacros(
  user: CurrentUser | null | undefined,
  weightKg?: number,
): SmartMacroResult | null {
  if (!user || !user.birthDate || !user.sex || !user.heightCm || !user.activityLevel || !user.goalType) {
    return null;
  }
  const age = ageFromBirth(user.birthDate);
  if (age < 10 || age > 120) return null;

  const heightCm = Number(user.heightCm);
  if (!Number.isFinite(heightCm) || heightCm <= 0) return null;

  const w = weightKg ?? 70;
  const sex: Sex = user.sex;
  // Mifflin-St Jeor
  const bmrBase = 10 * w + 6.25 * heightCm - 5 * age;
  const bmr = sex === "male" ? bmrBase + 5 : sex === "female" ? bmrBase - 161 : bmrBase - 78;

  const tdee = bmr * ACTIVITY_MULTIPLIER[user.activityLevel];
  const calories = Math.max(1200, Math.round(tdee + GOAL_DELTA[user.goalType]));

  const split = MACRO_SPLIT[user.goalType];
  const protein = Math.round((calories * split.protein) / 4);
  const carbs = Math.round((calories * split.carbs) / 4);
  const fat = Math.round((calories * split.fat) / 9);

  return {
    calories,
    protein,
    carbs,
    fat,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
  };
}
