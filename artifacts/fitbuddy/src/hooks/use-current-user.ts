import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export type CurrentUser = {
  id: string;
  email: string | null;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
};

export function useCurrentUser() {
  const { isLoaded, isSignedIn } = useAuth();
  return useQuery<CurrentUser | null>({
    queryKey: ["current-user"],
    enabled: isLoaded && isSignedIn,
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/auth/user`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load user");
      return (await res.json()) as CurrentUser | null;
    },
    staleTime: 60_000,
  });
}
