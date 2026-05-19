import { Layout } from "@/components/layout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Copy, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { useApp } from "@/contexts/app-context";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@clerk/react";
import {
  getDiaryRange,
  copyDay,
  type DiaryRangeEntry,
  type MealType,
} from "@/lib/diary-api";

function startOfWeek(d: Date): Date {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  const day = out.getDay(); // 0 = Sun
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  out.setDate(out.getDate() + diff);
  return out;
}

function fmt(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export default function MealPlan() {
  const { t, language } = useApp();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));

  const from = fmt(weekStart);
  const to = fmt(addDays(weekStart, 6));

  const { data, isLoading } = useQuery({
    queryKey: ["diary-range", from, to],
    enabled: isLoaded && isSignedIn,
    queryFn: () => getDiaryRange(from, to, getToken),
  });

  const copyDayMut = useMutation({
    mutationFn: ({ fromDate, toDate }: { fromDate: string; toDate: string }) =>
      copyDay(fromDate, toDate, true, getToken),
    onSuccess: (r) => {
      toast({ title: `${r.copied} ${t.mealPlan.entriesCopied}` });
      qc.invalidateQueries({ queryKey: ["diary-range"] });
    },
    onError: () => toast({ title: t.mealPlan.copyError, variant: "destructive" }),
  });

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const mealTypes: MealType[] = ["breakfast", "lunch", "dinner", "snacks"];

  const dayLabel = (d: Date) =>
    d.toLocaleDateString(language === "ro" ? "ro-RO" : "en-US", {
      weekday: "long",
      day: "numeric",
      month: "short",
    });

  const mealLabel = (m: MealType) => {
    const map: Record<MealType, string> = {
      breakfast: t.diary.breakfast,
      lunch: t.diary.lunch,
      dinner: t.diary.dinner,
      snacks: t.diary.snacks,
    };
    return map[m];
  };

  const foodName = (e: DiaryRangeEntry) =>
    language === "ro" && e.food.nameRo ? e.food.nameRo : e.food.name;

  const todayStr = fmt(new Date());

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{t.mealPlan.title}</h1>
            <p className="text-muted-foreground">{t.mealPlan.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setWeekStart(addDays(weekStart, -7))}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" onClick={() => setWeekStart(startOfWeek(new Date()))}>
              {t.mealPlan.thisWeek}
            </Button>
            <Button variant="outline" size="icon" onClick={() => setWeekStart(addDays(weekStart, 7))}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="h-64 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {days.map((d) => {
              const ds = fmt(d);
              const entries = data?.days[ds] ?? [];
              const totalCal = entries.reduce(
                (s, e) => s + e.food.calories * e.servings,
                0,
              );
              const isToday = ds === todayStr;
              return (
                <Card key={ds} className={isToday ? "border-primary" : ""}>
                  <CardHeader className="flex flex-row items-center justify-between py-3">
                    <CardTitle className="text-base capitalize">
                      {dayLabel(d)}
                      {isToday && <span className="ml-2 text-xs text-primary">• {t.mealPlan.today}</span>}
                    </CardTitle>
                    <span className="text-sm font-semibold text-primary">
                      {Math.round(totalCal)} kcal
                    </span>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {mealTypes.map((m) => {
                      const mealEntries = entries.filter((e) => e.mealType === m);
                      return (
                        <div key={m} className="text-sm">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-muted-foreground">{mealLabel(m)}</span>
                            <Link href={`/diary/add?meal=${m}&date=${ds}&plan=${ds > todayStr ? "1" : "0"}`}>
                              <Button variant="ghost" size="icon" className="h-6 w-6">
                                <Plus className="w-3 h-3" />
                              </Button>
                            </Link>
                          </div>
                          {mealEntries.length === 0 ? (
                            <p className="text-xs text-muted-foreground italic pl-2">—</p>
                          ) : (
                            <ul className="space-y-0.5 pl-2">
                              {mealEntries.map((e) => (
                                <li key={e.id} className="text-xs flex justify-between gap-2">
                                  <span className="truncate">{foodName(e)}</span>
                                  <span className="text-muted-foreground shrink-0">
                                    {Math.round(e.food.calories * e.servings)} kcal
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                    {entries.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full mt-2"
                        disabled={copyDayMut.isPending}
                        onClick={() => {
                          const next = fmt(addDays(d, 1));
                          copyDayMut.mutate({ fromDate: ds, toDate: next });
                        }}
                      >
                        <Copy className="w-3 h-3 mr-2" />
                        {t.mealPlan.copyToNextDay}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
