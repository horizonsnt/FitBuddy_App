import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import type { Food } from "@workspace/api-client-react";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export function useFavorites() {
  const { isLoaded, isSignedIn } = useAuth();
  return useQuery<Food[]>({
    queryKey: ["favorites"],
    enabled: isLoaded && isSignedIn,
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/foods/favorites`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load favorites");
      return (await res.json()) as Food[];
    },
    staleTime: 30_000,
  });
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ foodId, isFavorite }: { foodId: number; isFavorite: boolean }) => {
      const method = isFavorite ? "DELETE" : "POST";
      const res = await fetch(`${API_BASE}/api/foods/${foodId}/favorite`, {
        method,
        credentials: "include",
      });
      if (!res.ok && res.status !== 204) throw new Error("Failed to toggle favorite");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["favorites"] });
    },
  });
}
