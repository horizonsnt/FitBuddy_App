import { Layout } from "@/components/layout";
import { useGetGoals, useUpdateGoals, getGetGoalsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/app-context";
import { Sparkles } from "lucide-react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { computeSmartMacros } from "@/lib/macros";

export default function Goals() {
  const { data: goals, isLoading } = useGetGoals();
  const updateGoals = useUpdateGoals();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useApp();
  const { data: currentUser } = useCurrentUser();

  const handleSuggestMacros = () => {
    const result = computeSmartMacros(currentUser);
    if (!result) {
      toast({ title: t.smartMacros.needProfile, variant: "destructive" });
      return;
    }
    setFormData((prev) => ({
      ...prev,
      calories: String(result.calories),
      protein: String(result.protein),
      carbs: String(result.carbs),
      fat: String(result.fat),
    }));
    toast({ title: t.smartMacros.suggested });
  };

  const [formData, setFormData] = useState({
    calories: "",
    protein: "",
    carbs: "",
    fat: "",
    weightGoalLbs: ""
  });

  const initializedRef = useRef(false);

  useEffect(() => {
    if (goals && !initializedRef.current) {
      setFormData({
        calories: goals.calories.toString(),
        protein: goals.protein.toString(),
        carbs: goals.carbs.toString(),
        fat: goals.fat.toString(),
        weightGoalLbs: goals.weightGoalLbs?.toString() || ""
      });
      initializedRef.current = true;
    }
  }, [goals]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateGoals.mutate({
      data: {
        calories: Number(formData.calories),
        protein: Number(formData.protein),
        carbs: Number(formData.carbs),
        fat: Number(formData.fat),
        weightGoalLbs: formData.weightGoalLbs ? Number(formData.weightGoalLbs) : undefined
      }
    }, {
      onSuccess: () => {
        toast({ title: t.goals.goalsSaved });
        queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() });
      }
    });
  };

  if (isLoading) return <Layout><div className="animate-pulse space-y-6"><div className="h-8 bg-muted rounded w-48" /></div></Layout>;

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.goals.title}</h1>
          <p className="text-muted-foreground">{t.goals.subtitle}</p>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>{t.goals.dailyTargets}</CardTitle>
              <CardDescription>{t.goals.dailyTargetsDesc}</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={handleSuggestMacros}
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {t.smartMacros.suggestButton}
            </Button>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">{t.smartMacros.description}</p>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t.goals.dailyCalories}</label>
                <Input required type="number" value={formData.calories} onChange={e => setFormData({...formData, calories: e.target.value})} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-chart-2">{t.goals.proteinG}</label>
                  <Input required type="number" value={formData.protein} onChange={e => setFormData({...formData, protein: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-chart-1">{t.goals.carbsG}</label>
                  <Input required type="number" value={formData.carbs} onChange={e => setFormData({...formData, carbs: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-chart-3">{t.goals.fatG}</label>
                  <Input required type="number" value={formData.fat} onChange={e => setFormData({...formData, fat: e.target.value})} />
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t border-border">
                <label className="text-sm font-medium">{t.goals.goalWeight}</label>
                <Input type="number" value={formData.weightGoalLbs} onChange={e => setFormData({...formData, weightGoalLbs: e.target.value})} />
              </div>

              <Button type="submit" className="w-full" disabled={updateGoals.isPending}>
                {t.goals.saveGoals}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
