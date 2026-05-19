import { Layout } from "@/components/layout";
import { getTodayStr } from "@/lib/date-utils";
import { useGetDiary, useDeleteDiaryEntry, getGetDiaryQueryKey } from "@workspace/api-client-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Copy, Star } from "lucide-react";
import { useFavoriteIds, useToggleFavorite } from "@/hooks/use-favorites";
import { Link } from "wouter";
import { DiaryEntryMealType, type DiaryDayEntries, type DiaryEntry } from "@workspace/api-client-react";
import { useApp } from "@/contexts/app-context";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@clerk/react";
import { copyDay } from "@/lib/diary-api";

export default function Diary() {
  const today = getTodayStr();
  const { data: diary, isLoading } = useGetDiary({ date: today });
  const queryClient = useQueryClient();
  const deleteEntry = useDeleteDiaryEntry();
  const favoriteIds = useFavoriteIds();
  const toggleFavorite = useToggleFavorite();
  const { t } = useApp();
  const { toast } = useToast();
  const { getToken } = useAuth();

  const yesterdayStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  })();

  const copyYesterdayMut = useMutation({
    mutationFn: () => copyDay(yesterdayStr, today, false, getToken),
    onSuccess: (r) => {
      if (r.copied === 0) {
        toast({ title: t.copyDiary.nothingToCopy });
      } else {
        toast({ title: `${r.copied} ${t.copyDiary.copied}` });
        queryClient.invalidateQueries({ queryKey: getGetDiaryQueryKey({ date: today }) });
      }
    },
    onError: () => toast({ title: t.copyDiary.copyError, variant: "destructive" }),
  });

  const handleDelete = (id: number) => {
    deleteEntry.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDiaryQueryKey({ date: today }) });
      }
    });
  };

  const mealTypes: DiaryEntryMealType[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

  const mealLabel = (meal: DiaryEntryMealType) => {
    const map: Record<DiaryEntryMealType, string> = {
      breakfast: t.diary.breakfast,
      lunch: t.diary.lunch,
      dinner: t.diary.dinner,
      snacks: t.diary.snacks,
    };
    return map[meal];
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-48" />
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-40 bg-muted rounded-xl" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex justify-between items-center gap-3 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{t.diary.title}</h1>
            <p className="text-muted-foreground">{t.diary.subtitle}</p>
          </div>
          <Button
            variant="outline"
            onClick={() => copyYesterdayMut.mutate()}
            disabled={copyYesterdayMut.isPending}
          >
            <Copy className="w-4 h-4 mr-2" />
            {t.copyDiary.copyYesterday}
          </Button>
        </div>

        <div className="space-y-6">
          {mealTypes.map(meal => {
            const entries: DiaryEntry[] = diary?.entries[meal as keyof DiaryDayEntries] || [];
            const mealCals = entries.reduce((acc: number, e: DiaryEntry) => acc + e.calories, 0);

            return (
              <Card key={meal} className="overflow-hidden">
                <CardHeader className="bg-muted/50 py-4 flex flex-row items-center justify-between border-b border-border">
                  <CardTitle className="text-lg">{mealLabel(meal)}</CardTitle>
                  <span className="font-bold text-primary">{mealCals} kcal</span>
                </CardHeader>
                <CardContent className="p-0">
                  {entries.length === 0 ? (
                    <div className="p-6 text-center text-muted-foreground">
                      {t.diary.noFoods} {mealLabel(meal).toLowerCase()} {t.diary.yet}
                    </div>
                  ) : (
                    <div className="divide-y divide-border">
                      {entries.map(entry => {
                        const isFav = favoriteIds.has(entry.food.id);
                        return (
                          <div key={entry.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                            <div>
                              <p className="font-medium">{entry.food.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {entry.servings} x {entry.food.servingSize} {entry.food.servingUnit}
                              </p>
                            </div>
                            <div className="flex items-center gap-4 sm:gap-6">
                              <div className="text-right">
                                <p className="font-bold">{entry.calories} kcal</p>
                                <p className="text-xs text-muted-foreground">
                                  {entry.protein}g P • {entry.carbs}g C • {entry.fat}g F
                                </p>
                              </div>
                              <div className="flex items-center">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-pressed={isFav}
                                  aria-label={isFav ? t.favorites.removeFromFavorites : t.favorites.addToFavorites}
                                  title={isFav ? t.favorites.removeFromFavorites : t.favorites.addToFavorites}
                                  onClick={() => toggleFavorite.mutate({ food: entry.food, isFavorite: isFav })}
                                >
                                  <Star
                                    className={`w-4 h-4 ${isFav ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`}
                                  />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  onClick={() => handleDelete(entry.id)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="p-4 bg-muted/20 border-t border-border">
                    <Link href={`/diary/add?meal=${meal}`} className="w-full">
                      <Button variant="outline" className="w-full text-primary hover:text-primary">
                        <Plus className="w-4 h-4 mr-2" />
                        {t.diary.addFood}
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {diary?.totals && (
            <Card className="bg-primary text-primary-foreground border-primary">
              <CardContent className="p-6 flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-lg mb-1">{t.diary.total}</h3>
                  <div className="flex gap-4 text-sm opacity-90">
                    <span>{diary.totals.protein}g {t.dashboard.protein}</span>
                    <span>{diary.totals.carbs}g {t.dashboard.carbs}</span>
                    <span>{diary.totals.fat}g {t.dashboard.fat}</span>
                  </div>
                </div>
                <div className="text-3xl font-black">
                  {diary.totals.calories} kcal
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </Layout>
  );
}
