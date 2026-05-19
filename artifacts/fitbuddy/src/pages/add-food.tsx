import { Layout } from "@/components/layout";
import { useState, useCallback } from "react";
import { useSearchFoods, useAddDiaryEntry, getGetDiaryQueryKey } from "@workspace/api-client-react";
import { useLocation, useSearch } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, ScanLine, Loader2 } from "lucide-react";
import { getTodayStr } from "@/lib/date-utils";
import { Card, CardContent } from "@/components/ui/card";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/use-debounce";
import { DiaryEntryInputMealType } from "@workspace/api-client-react/src/generated/api.schemas";
import { useApp } from "@/contexts/app-context";
import { BarcodeScanner } from "@/components/barcode-scanner";

interface OFFProduct {
  product_name?: string;
  brands?: string;
  nutriments?: {
    "energy-kcal_100g"?: number;
    proteins_100g?: number;
    carbohydrates_100g?: number;
    fat_100g?: number;
    fiber_100g?: number;
    sugars_100g?: number;
    sodium_100g?: number;
  };
  serving_size?: string;
}

export default function AddFood() {
  const [, setLocation] = useLocation();
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);
  const defaultMeal = (params.get("meal") as DiaryEntryInputMealType) || "breakfast";
  const { t } = useApp();

  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 500);

  const [showScanner, setShowScanner] = useState(false);
  const [barcodeState, setBarcodeState] = useState<"idle" | "looking" | "found" | "notfound">("idle");
  const [scannedFood, setScannedFood] = useState<OFFProduct | null>(null);
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);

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

  const handleBarcodeDetected = useCallback(async (barcode: string) => {
    setShowScanner(false);
    setScannedBarcode(barcode);
    setBarcodeState("looking");

    try {
      const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
      const data = await res.json();

      if (data.status === 1 && data.product) {
        setScannedFood(data.product as OFFProduct);
        setBarcodeState("found");
      } else {
        setBarcodeState("notfound");
        setQuery(barcode);
      }
    } catch {
      setBarcodeState("notfound");
      setQuery(barcode);
    }
  }, []);

  const handleAddScannedFood = async () => {
    if (!scannedFood) return;
    const n = scannedFood.nutriments ?? {};
    const foodData = {
      name: scannedFood.product_name ?? "Unknown Product",
      brand: scannedFood.brands ?? undefined,
      calories: n["energy-kcal_100g"] ?? 0,
      protein: n.proteins_100g ?? 0,
      carbs: n.carbohydrates_100g ?? 0,
      fat: n.fat_100g ?? 0,
      fiber: n.fiber_100g ?? undefined,
      sugar: n.sugars_100g ?? undefined,
      sodium: n.sodium_100g ? n.sodium_100g * 1000 : undefined,
      servingSize: 100,
      servingUnit: "g",
    };

    try {
      const res = await fetch("/api/foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(foodData),
      });
      const created = await res.json();
      handleAdd(created.id);
    } catch {
      // silently fail — reset
    }
  };

  const mealLabel = () => {
    const map: Record<DiaryEntryInputMealType, string> = {
      breakfast: t.diary.breakfast,
      lunch: t.diary.lunch,
      dinner: t.diary.dinner,
      snacks: t.diary.snacks,
    };
    return map[defaultMeal];
  };

  return (
    <Layout>
      {showScanner && (
        <BarcodeScanner
          onDetected={handleBarcodeDetected}
          onClose={() => setShowScanner(false)}
        />
      )}

      <div className="space-y-8 max-w-2xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.addFood.title} {mealLabel()}</h1>
          <p className="text-muted-foreground">{t.addFood.subtitle}</p>
        </div>

        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
            <Input
              className="pl-10 h-12 text-lg"
              placeholder={t.addFood.searchPlaceholder}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setBarcodeState("idle");
                setScannedFood(null);
              }}
            />
          </div>
          <Button
            variant="outline"
            className="h-12 px-4 flex-shrink-0 gap-2"
            onClick={() => {
              setBarcodeState("idle");
              setScannedFood(null);
              setShowScanner(true);
            }}
          >
            <ScanLine className="w-5 h-5" />
            <span className="hidden sm:inline">{t.addFood.scanBarcode}</span>
          </Button>
        </div>

        {/* Barcode result */}
        {barcodeState === "looking" && (
          <div className="flex items-center gap-3 p-4 rounded-xl border border-border bg-muted/40">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <div>
              <p className="font-medium">{t.addFood.barcodeFound}: {scannedBarcode}</p>
              <p className="text-sm text-muted-foreground">{t.addFood.lookingUp}</p>
            </div>
          </div>
        )}

        {barcodeState === "found" && scannedFood && (
          <Card className="border-primary/50 bg-primary/5">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">{t.addFood.productFound}</p>
                  <h3 className="font-bold text-lg">{scannedFood.product_name ?? "Unknown Product"}</h3>
                  {scannedFood.brands && <p className="text-sm text-muted-foreground">{scannedFood.brands}</p>}
                  <p className="text-xs font-medium mt-2">
                    {scannedFood.nutriments?.["energy-kcal_100g"] ?? 0} kcal •{" "}
                    {scannedFood.nutriments?.proteins_100g ?? 0}g P •{" "}
                    {scannedFood.nutriments?.carbohydrates_100g ?? 0}g C •{" "}
                    {scannedFood.nutriments?.fat_100g ?? 0}g F
                    <span className="text-muted-foreground"> / 100g</span>
                  </p>
                </div>
                <Button onClick={handleAddScannedFood} disabled={addEntry.isPending}>
                  <Plus className="w-4 h-4 mr-2" />
                  {t.addFood.add}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {barcodeState === "notfound" && (
          <div className="p-4 rounded-xl border border-dashed border-border text-muted-foreground text-sm text-center">
            {t.addFood.productNotFound}
          </div>
        )}

        {/* Search results */}
        <div className="space-y-4">
          {isLoading && debouncedQuery.length > 2 && (
            <div className="text-center p-8 text-muted-foreground">{t.addFood.searching}</div>
          )}

          {foods && foods.length === 0 && barcodeState === "idle" && (
            <div className="text-center p-8 bg-muted/50 rounded-xl border border-dashed border-border text-muted-foreground">
              {t.addFood.noResults} "{debouncedQuery}"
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
                  {t.addFood.add}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
}
