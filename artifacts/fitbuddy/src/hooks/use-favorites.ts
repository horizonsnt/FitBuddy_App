import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import type { Food } from "@workspace/api-client-react";
import { API_BASE, authedFetch } from "@/lib/authed-fetch";

const FAVORITES_QUERY_KEY = ["favorites"] as const;

export function useFavorites() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  return useQuery<Food[]>({
    queryKey: FAVORITES_QUERY_KEY,
    enabled: isLoaded && isSignedIn,
    queryFn: async () => {
      const res = await authedFetch(
        `${API_BASE}/api/foods/favorites`,
        { method: "GET" },
        getToken,
      );
      if (!res.ok) throw new Error("Failed to load favorites");
      return (await res.json()) as Food[];
    },
    staleTime: 60_000,
  });
}

export function useFavoriteIds(): Set<number> {
  const { data } = useFavorites();
  return useMemo(() => new Set((data ?? []).map((f) => f.id)), [data]);
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  const { getToken } = useAuth();
  return useMutation({
    mutationFn: async ({ food, isFavorite }: { food: Food; isFavorite: boolean }) => {
      const method = isFavorite ? "DELETE" : "POST";
      const res = await authedFetch(
        `${API_BASE}/api/foods/${food.id}/favorite`,
        { method },
        getToken,
      );
      if (!res.ok && res.status !== 204) {
        throw new Error("Failed to toggle favorite");
      }
    },
    onMutate: async ({ food, isFavorite }) => {
      await qc.cancelQueries({ queryKey: FAVORITES_QUERY_KEY });
      const previous = qc.getQueryData<Food[]>(FAVORITES_QUERY_KEY) ?? [];
      const next = isFavorite
        ? previous.filter((f) => f.id !== food.id)
        : previous.some((f) => f.id === food.id)
          ? previous
          : [...previous, food];
      qc.setQueryData<Food[]>(FAVORITES_QUERY_KEY, next);
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(FAVORITES_QUERY_KEY, ctx.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: FAVORITES_QUERY_KEY });
    },
  });
}
