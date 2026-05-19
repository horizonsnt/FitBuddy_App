import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { API_BASE, authedFetch } from "@/lib/authed-fetch";

export type Sex = "male" | "female" | "other";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "very_active" | "extra_active";
export type GoalType = "lose" | "maintain" | "gain";

export type CurrentUser = {
  id: string;
  email: string | null;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;

  birthDate: string | null;
  sex: Sex | null;
  heightCm: string | null;
  activityLevel: ActivityLevel | null;
  goalType: GoalType | null;
  profileCompleted: boolean;

  remindersEnabled: boolean;
  reminderBreakfast: string | null;
  reminderLunch: string | null;
  reminderDinner: string | null;
  reminderDailyLog: boolean;
  reminderWeeklyWeighIn: boolean;
  weighInDay: number | null;
  weighInTime: string | null;
};

export function useCurrentUser() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  return useQuery<CurrentUser | null>({
    queryKey: ["current-user"],
    enabled: isLoaded && isSignedIn,
    queryFn: async () => {
      const res = await authedFetch(`${API_BASE}/api/auth/user`, { method: "GET" }, getToken);
      if (!res.ok) throw new Error("Failed to load user");
      return (await res.json()) as CurrentUser | null;
    },
    staleTime: 60_000,
  });
}
