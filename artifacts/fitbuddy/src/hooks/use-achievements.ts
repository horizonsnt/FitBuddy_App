import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { API_BASE, authedFetch } from "@/lib/authed-fetch";

export type AchievementKey =
  | "first_meal"
  | "first_workout"
  | "first_weight"
  | "ten_workouts"
  | "fifty_foods"
  | "hundred_foods"
  | "seven_day_streak"
  | "meal_planner"
  | "weight_goal_hit";

export type Achievement = {
  key: AchievementKey;
  unlocked: boolean;
  unlockedAt: string | null;
};

export type AchievementsResponse = {
  stats: {
    totalDiary: number;
    totalExercise: number;
    totalWeight: number;
    hasPlan: boolean;
    streak: number;
    latestWeight: number | null;
    weightGoal: number | null;
  };
  achievements: Achievement[];
};

export function useAchievements() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  return useQuery<AchievementsResponse>({
    queryKey: ["achievements"],
    enabled: isLoaded && isSignedIn,
    queryFn: async () => {
      const res = await authedFetch(`${API_BASE}/api/achievements`, { method: "GET" }, getToken);
      if (!res.ok) throw new Error("Failed to load achievements");
      return (await res.json()) as AchievementsResponse;
    },
    staleTime: 30_000,
  });
}
