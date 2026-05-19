import { Layout } from "@/components/layout";
import { getTodayStr, formatDateStr } from "@/lib/date-utils";
import { useGetDashboardSummary } from "@workspace/api-client-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Droplets, Flame, Utensils, Trophy, Zap } from "lucide-react";
import { useApp } from "@/contexts/app-context";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const today = getTodayStr();
  const { data: summary, isLoading, isError, refetch } = useGetDashboardSummary({ date: today });
  const { t } = useApp();

  if (isLoading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-48" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 bg-muted rounded-xl" />
            <div className="h-64 bg-muted rounded-xl" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!summary) {
    return (
      <Layout>
        <div className="space-y-4">
          <h1 className="text-3xl font-bold tracking-tight">{t.dashboard.title}</h1>
          <p className="text-muted-foreground">{formatDateStr(today)}</p>
          <Card>
            <CardContent className="pt-6 flex flex-col items-center gap-3 text-center">
              <p className="text-muted-foreground">
                {isError
                  ? "Couldn't load your dashboard. Please try again."
                  : "No data yet for today."}
              </p>
              <Button variant="outline" onClick={() => refetch()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  const macroData = [
    { name: t.dashboard.carbs, value: summary.carbs, color: "var(--chart-1)" },
    { name: t.dashboard.protein, value: summary.protein, color: "var(--chart-2)" },
    { name: t.dashboard.fat, value: summary.fat, color: "var(--chart-3)" },
  ];

  const calData = [
    { name: t.dashboard.calories, value: summary.caloriesConsumed, color: "var(--chart-1)" },
    { name: t.dashboard.remaining, value: Math.max(0, summary.caloriesGoal - summary.caloriesConsumed), color: "var(--muted)" },
  ];

  const streakColor =
    summary.currentStreak >= 30
      ? "text-yellow-500"
      : summary.currentStreak >= 7
      ? "text-orange-500"
      : "text-primary";

  const streakBg =
    summary.currentStreak >= 30
      ? "bg-yellow-500/10"
      : summary.currentStreak >= 7
      ? "bg-orange-500/10"
      : "bg-primary/10";

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{t.dashboard.title}</h1>
            <p className="text-muted-foreground">{formatDateStr(today)}</p>
          </div>
          {summary.currentStreak > 0 && (
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${streakBg}`}>
              <span className="text-2xl">🔥</span>
              <div className="text-right">
                <p className={`text-2xl font-bold leading-none ${streakColor}`}>{summary.currentStreak}</p>
                <p className={`text-xs font-medium ${streakColor}`}>{t.dashboard.dayStreak}</p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6 flex items-center gap-4">
              <div className="p-3 bg-primary/10 text-primary rounded-lg">
                <Utensils className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t.dashboard.calories}</p>
                <h3 className="text-2xl font-bold">{summary.caloriesConsumed} / {summary.caloriesGoal}</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 flex items-center gap-4">
              <div className="p-3 bg-chart-3/10 text-chart-3 rounded-lg">
                <Flame className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t.dashboard.burned}</p>
                <h3 className="text-2xl font-bold">{summary.caloriesBurned} kcal</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 flex items-center gap-4">
              <div className="p-3 bg-chart-2/10 text-chart-2 rounded-lg">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t.dashboard.workouts}</p>
                <h3 className="text-2xl font-bold">{summary.exerciseCount}</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 flex items-center gap-4">
              <div className="p-3 bg-chart-4/10 text-chart-4 rounded-lg">
                <Droplets className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t.dashboard.water}</p>
                <h3 className="text-2xl font-bold">{summary.waterGlasses} {t.dashboard.glasses}</h3>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border-orange-500/20 bg-gradient-to-br from-orange-500/5 to-transparent">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-4xl">🔥</div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{t.dashboard.streak}</p>
                    <p className="text-4xl font-bold text-orange-500 leading-none">
                      {summary.currentStreak}
                      <span className="text-lg font-normal text-muted-foreground ml-1">{t.dashboard.dayStreak}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Trophy className="w-5 h-5 text-yellow-500" />
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">{t.dashboard.longestStreak}</p>
                    <p className="text-xl font-bold text-yellow-500">{summary.longestStreak}</p>
                  </div>
                </div>
              </div>
              {summary.currentStreak === 0 && (
                <p className="text-sm text-muted-foreground mt-3 flex items-center gap-1">
                  <Zap className="w-4 h-4" />
                  {" "}
                  {summary.longestStreak > 0
                    ? (summary.longestStreak === 1 ? "Log today to start a new streak!" : `Best: ${summary.longestStreak} days — log today to restart!`)
                    : "Log a meal today to start your streak!"}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 flex flex-col justify-center h-full">
              <div className="grid grid-cols-3 divide-x divide-border text-center">
                <div className="px-4">
                  <p className="text-2xl font-bold text-chart-2">{summary.protein}g</p>
                  <p className="text-xs text-muted-foreground mt-1">{t.dashboard.protein}</p>
                  <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-chart-2 rounded-full" style={{ width: `${Math.min(100, (summary.protein / summary.proteinGoal) * 100)}%` }} />
                  </div>
                </div>
                <div className="px-4">
                  <p className="text-2xl font-bold text-chart-1">{summary.carbs}g</p>
                  <p className="text-xs text-muted-foreground mt-1">{t.dashboard.carbs}</p>
                  <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-chart-1 rounded-full" style={{ width: `${Math.min(100, (summary.carbs / summary.carbsGoal) * 100)}%` }} />
                  </div>
                </div>
                <div className="px-4">
                  <p className="text-2xl font-bold text-chart-3">{summary.fat}g</p>
                  <p className="text-xs text-muted-foreground mt-1">{t.dashboard.fat}</p>
                  <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-chart-3 rounded-full" style={{ width: `${Math.min(100, (summary.fat / summary.fatGoal) * 100)}%` }} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t.dashboard.calorieGoal}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={calData}
                      innerRadius={80}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {calData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-4xl font-bold text-primary">{summary.caloriesRemaining}</span>
                  <span className="text-sm text-muted-foreground">{t.dashboard.remaining}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.dashboard.macros}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-muted-foreground">{t.dashboard.protein} ({summary.protein}g / {summary.proteinGoal}g)</span>
                    <span className="text-chart-2 font-bold">{Math.round((summary.protein / summary.proteinGoal) * 100) || 0}%</span>
                  </div>
                  <div className="h-3 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-chart-2 rounded-full" style={{ width: `${Math.min(100, (summary.protein / summary.proteinGoal) * 100)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-muted-foreground">{t.dashboard.carbs} ({summary.carbs}g / {summary.carbsGoal}g)</span>
                    <span className="text-chart-1 font-bold">{Math.round((summary.carbs / summary.carbsGoal) * 100) || 0}%</span>
                  </div>
                  <div className="h-3 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-chart-1 rounded-full" style={{ width: `${Math.min(100, (summary.carbs / summary.carbsGoal) * 100)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-muted-foreground">{t.dashboard.fat} ({summary.fat}g / {summary.fatGoal}g)</span>
                    <span className="text-chart-3 font-bold">{Math.round((summary.fat / summary.fatGoal) * 100) || 0}%</span>
                  </div>
                  <div className="h-3 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-chart-3 rounded-full" style={{ width: `${Math.min(100, (summary.fat / summary.fatGoal) * 100)}%` }} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
