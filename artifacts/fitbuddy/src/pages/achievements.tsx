import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Trophy, Flame, Apple, Dumbbell, Scale, Calendar, Target, Award, Star, Lock } from "lucide-react";
import { useApp } from "@/contexts/app-context";
import { useAchievements, type AchievementKey } from "@/hooks/use-achievements";

const ICON_MAP: Record<AchievementKey, React.ComponentType<{ className?: string }>> = {
  first_meal: Apple,
  first_workout: Dumbbell,
  first_weight: Scale,
  seven_day_streak: Flame,
  ten_workouts: Trophy,
  fifty_foods: Star,
  hundred_foods: Award,
  meal_planner: Calendar,
  weight_goal_hit: Target,
};

export default function AchievementsPage() {
  const { t, language } = useApp();
  const { data, isLoading } = useAchievements();

  const labels = t.achievements;

  const TITLES: Record<AchievementKey, string> = {
    first_meal: labels.firstMeal,
    first_workout: labels.firstWorkout,
    first_weight: labels.firstWeight,
    seven_day_streak: labels.sevenDayStreak,
    ten_workouts: labels.tenWorkouts,
    fifty_foods: labels.fiftyFoods,
    hundred_foods: labels.hundredFoods,
    meal_planner: labels.mealPlanner,
    weight_goal_hit: labels.weightGoalHit,
  };
  const DESCS: Record<AchievementKey, string> = {
    first_meal: labels.firstMealDesc,
    first_workout: labels.firstWorkoutDesc,
    first_weight: labels.firstWeightDesc,
    seven_day_streak: labels.sevenDayStreakDesc,
    ten_workouts: labels.tenWorkoutsDesc,
    fifty_foods: labels.fiftyFoodsDesc,
    hundred_foods: labels.hundredFoodsDesc,
    meal_planner: labels.mealPlannerDesc,
    weight_goal_hit: labels.weightGoalHitDesc,
  };

  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString(language === "ro" ? "ro-RO" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const unlockedCount = data?.achievements.filter((a) => a.unlocked).length ?? 0;
  const totalCount = data?.achievements.length ?? 0;

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{labels.title}</h1>
          <p className="text-muted-foreground">{labels.subtitle}</p>
        </div>

        {data && (
          <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="pt-6 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                <Trophy className="w-10 h-10 text-primary" />
                <div>
                  <p className="text-2xl font-bold">
                    {unlockedCount} / {totalCount}
                  </p>
                  <p className="text-sm text-muted-foreground">{labels.unlockedLabel}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-2xl font-bold text-primary">{data.stats.streak}</p>
                  <p className="text-xs text-muted-foreground">{labels.streakDays}</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary">{data.stats.totalDiary}</p>
                  <p className="text-xs text-muted-foreground">{labels.foodsLogged}</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary">{data.stats.totalExercise}</p>
                  <p className="text-xs text-muted-foreground">{labels.workoutsLogged}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-32 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data?.achievements.map((a) => {
              const Icon = ICON_MAP[a.key];
              return (
                <Card
                  key={a.key}
                  className={
                    a.unlocked
                      ? "border-primary/40 bg-primary/5"
                      : "opacity-60 grayscale"
                  }
                >
                  <CardContent className="pt-6 flex items-start gap-4">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                        a.unlocked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {a.unlocked ? <Icon className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold">{TITLES[a.key]}</h3>
                      <p className="text-sm text-muted-foreground">{DESCS[a.key]}</p>
                      {a.unlocked && a.unlockedAt && (
                        <p className="text-xs text-primary mt-1">
                          {labels.unlockedOn} {fmtDate(a.unlockedAt)}
                        </p>
                      )}
                    </div>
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
