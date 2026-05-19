import { Layout } from "@/components/layout";
import { useState } from "react";
import { useSearchFoods, useAddDiaryEntry, getGetDiaryQueryKey } from "@workspace/api-client-react";
import { useLocation, useSearch } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus } from "lucide-react";
import { getTodayStr } from "@/lib/date-utils";
import { Card, CardContent } from "@/components/ui/card";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/use-debounce";
import { DiaryEntryInputMealType } from "@workspace/api-client-react/src/generated/api.schemas";

export default function AddFood() {
  const [, setLocation] = useLocation();
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);
  const defaultMeal = (params.get("meal") as DiaryEntryInputMealType) || "breakfast";

  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 500);

  const { data: foods, isLoading } = useSearchFoods(
    { q: debouncedQuery }, 
    { query: { enabled: debouncedQuery.length > 2, queryKey: ["searchFoods", debouncedQuery] } }
  );

  const addEntry = useAddDiaryEntry();
  const queryClient = useQueryClient();
  const today = getTodayStr();

  const handleAdd = (foodId: number) => {
    addEntry.mutate({
      data: {
        date: today,
        mealType: defaultMeal,
        foodId,
        servings: 1
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDiaryQueryKey({ date: today }) });
        setLocation("/diary");
      }
    });
  };

  return (
    <Layout>
      <div className="space-y-8 max-w-2xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight capitalize">Add {defaultMeal}</h1>
          <p className="text-muted-foreground">Search our food database</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
          <Input 
            className="pl-10 h-12 text-lg" 
            placeholder="Search for a food..." 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="space-y-4">
          {isLoading && debouncedQuery.length > 2 && (
            <div className="text-center p-8 text-muted-foreground">Searching...</div>
          )}
          
          {foods && foods.length === 0 && (
            <div className="text-center p-8 bg-muted/50 rounded-xl border border-dashed border-border text-muted-foreground">
              No foods found for "{debouncedQuery}"
            </div>
          )}

          {foods?.map(food => (
            <Card key={food.id} className="hover:border-primary/50 transition-colors">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <h3 className="font-bold">{food.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {food.brand && `${food.brand} • `}{food.servingSize} {food.servingUnit}
                  </p>
                  <p className="text-xs font-medium mt-1">
                    {food.calories} kcal • {food.protein}g P • {food.carbs}g C • {food.fat}g F
                  </p>
                </div>
                <Button 
                  onClick={() => handleAdd(food.id)}
                  disabled={addEntry.isPending}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
}
