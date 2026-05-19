import { Layout } from "@/components/layout";
import { getTodayStr } from "@/lib/date-utils";
import { useListExercises, useLogExercise, useDeleteExercise, getListExercisesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Dumbbell } from "lucide-react";
import { useState } from "react";
import { ExerciseLogInputCategory } from "@workspace/api-client-react/src/generated/api.schemas";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/contexts/app-context";

export default function Exercise() {
  const today = getTodayStr();
  const { data: exercises, isLoading } = useListExercises({ date: today });
  const queryClient = useQueryClient();
  const logExercise = useLogExercise();
  const deleteExercise = useDeleteExercise();
  const { t } = useApp();

  const [name, setName] = useState("");
  const [category, setCategory] = useState<ExerciseLogInputCategory>("cardio");
  const [duration, setDuration] = useState("");
  const [calories, setCalories] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logExercise.mutate({
      data: {
        date: today,
        name,
        category,
        durationMinutes: Number(duration),
        caloriesBurned: Number(calories)
      }
    }, {
      onSuccess: () => {
        setName("");
        setDuration("");
        setCalories("");
        queryClient.invalidateQueries({ queryKey: getListExercisesQueryKey({ date: today }) });
      }
    });
  };

  const handleDelete = (id: number) => {
    deleteExercise.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListExercisesQueryKey({ date: today }) });
      }
    });
  };

  if (isLoading) return <Layout><div className="animate-pulse space-y-6"><div className="h-8 bg-muted rounded w-48" /></div></Layout>;

  return (
    <Layout>
      <div className="space-y-8 max-w-4xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.exercise.title}</h1>
          <p className="text-muted-foreground">{t.exercise.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{t.exercise.logWorkout}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t.exercise.activityName}</label>
                    <Input required value={name} onChange={e => setName(e.target.value)} placeholder={t.exercise.activityNamePlaceholder} />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t.exercise.category}</label>
                    <Select value={category} onValueChange={(v: ExerciseLogInputCategory) => setCategory(v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cardio">{t.exercise.categories.cardio}</SelectItem>
                        <SelectItem value="strength">{t.exercise.categories.strength}</SelectItem>
                        <SelectItem value="flexibility">{t.exercise.categories.flexibility}</SelectItem>
                        <SelectItem value="sports">{t.exercise.categories.sports}</SelectItem>
                        <SelectItem value="other">{t.exercise.categories.other}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{t.exercise.minutes}</label>
                      <Input required type="number" min="1" value={duration} onChange={e => setDuration(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{t.exercise.calories}</label>
                      <Input required type="number" min="1" value={calories} onChange={e => setCalories(e.target.value)} />
                    </div>
                  </div>

                  <Button type="submit" className="w-full" disabled={logExercise.isPending}>
                    {t.exercise.saveWorkout}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-2 space-y-4">
            {exercises?.length === 0 ? (
              <div className="text-center p-12 border border-dashed rounded-xl text-muted-foreground flex flex-col items-center">
                <Dumbbell className="w-12 h-12 mb-4 opacity-50" />
                <p>{t.exercise.noExercises}</p>
              </div>
            ) : (
              exercises?.map(ex => (
                <Card key={ex.id}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="bg-primary/10 p-3 rounded-full text-primary">
                        <Dumbbell className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold">{ex.name}</h3>
                        <p className="text-sm text-muted-foreground capitalize">
                          {ex.category} • {ex.durationMinutes} min
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <span className="font-bold text-chart-3">{ex.caloriesBurned} kcal</span>
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDelete(ex.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
