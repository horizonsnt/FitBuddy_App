import { Layout } from "@/components/layout";
import { getTodayStr, formatDateStr } from "@/lib/date-utils";
import { useGetDashboardSummary } from "@workspace/api-client-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Droplets, Flame, Utensils } from "lucide-react";
import { useApp } from "@/contexts/app-context";

export default function Dashboard() {
  const today = getTodayStr();
  const { data: summary, isLoading } = useGetDashboardSummary({ date: today });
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

  if (!summary) return null;

  const macroData = [
    { name: t.dashboard.carbs, value: summary.carbs, color: "var(--chart-1)" },
    { name: t.dashboard.protein, value: summary.protein, color: "var(--chart-2)" },
    { name: t.dashboard.fat, value: summary.fat, color: "var(--chart-3)" },
  ];

  const calData = [
    { name: t.dashboard.calories, value: summary.caloriesConsumed, color: "var(--chart-1)" },
    { name: t.dashboard.remaining, value: Math.max(0, summary.caloriesGoal - summary.caloriesConsumed), color: "var(--muted)" },
  ];

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.dashboard.title}</h1>
          <p className="text-muted-foreground">{formatDateStr(today)}</p>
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
