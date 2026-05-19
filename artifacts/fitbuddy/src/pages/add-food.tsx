import { Layout } from "@/components/layout";
import { useState, useCallback, useMemo, useRef } from "react";
import { useListFoods, useAddDiaryEntry, getGetDiaryQueryKey } from "@workspace/api-client-react";
import type { Food } from "@workspace/api-client-react";
import { useLocation, useSearch } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, ScanLine, Loader2, Camera, X, CheckCircle, AlertCircle, Star } from "lucide-react";
import { useFavoriteIds, useToggleFavorite } from "@/hooks/use-favorites";
import { getTodayStr } from "@/lib/date-utils";
import { Card, CardContent } from "@/components/ui/card";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { authedFetch } from "@/lib/authed-fetch";
import { DiaryEntryInputMealType } from "@workspace/api-client-react";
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

interface AIScanResult {
  name: string;
  nameRo?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: number;
  servingUnit: string;
  confidence: number;
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ăâ]/g, "a")
    .replace(/[î]/g, "i")
    .replace(/[ș]/g, "s")
    .replace(/[ț]/g, "t");
}

function matchFood(food: Food, query: string, language: string): boolean {
  if (!query.trim()) return true;
  const q = normalize(query);
  const roName = food.nameRo ?? "";
  const displayName = language === "ro" && roName ? roName : food.name;
  if (normalize(displayName).includes(q)) return true;
  if (normalize(food.name).includes(q)) return true;
  if (roName && normalize(roName).includes(q)) return true;
  if (food.brand && normalize(food.brand).includes(q)) return true;
  return false;
}

function foodDisplayName(food: Food, language: string): string {
  if (language === "ro" && food.nameRo) return food.nameRo;
  return food.name;
}

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function resizeImage(file: File, maxDim = 1280, quality = 0.82): Promise<string> {
  const dataUrl = await toBase64(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });
  let { width, height } = img;
  if (width <= maxDim && height <= maxDim && file.size < 1_500_000) {
    return dataUrl;
  }
  const scale = Math.min(maxDim / width, maxDim / height, 1);
  width = Math.round(width * scale);
  height = Math.round(height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

export default function AddFood() {
  const [, setLocation] = useLocation();
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);
  const defaultMeal = (params.get("meal") as DiaryEntryInputMealType) || "breakfast";
  const dateParam = params.get("date");
  const isPlanParam = params.get("plan") === "1";
  const { t, language } = useApp();
  const { getToken } = useAuth();

  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [showScanner, setShowScanner] = useState(false);
  const [barcodeState, setBarcodeState] = useState<"idle" | "looking" | "found" | "notfound">("idle");
  const [scannedFood, setScannedFood] = useState<OFFProduct | null>(null);
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);

  const [showPhotoScanner, setShowPhotoScanner] = useState(false);
  const [photoState, setPhotoState] = useState<"idle" | "analyzing" | "result" | "error">("idle");
  const [aiResult, setAiResult] = useState<AIScanResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const { data: allFoods = [], isLoading } = useListFoods();
  const favoriteIds = useFavoriteIds();
  const toggleFavorite = useToggleFavorite();
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const filteredFoods = useMemo(() => {
    let list = allFoods;
    if (favoritesOnly) list = list.filter((f) => favoriteIds.has(f.id));
    if (query.trim()) list = list.filter((f) => matchFood(f, query, language));
    return list;
  }, [allFoods, query, language, favoritesOnly, favoriteIds]);

  const showResults = focused || query.trim().length > 0 || favoritesOnly;

  const addEntry = useAddDiaryEntry();
  const queryClient = useQueryClient();
  const today = getTodayStr();
  const targetDate = dateParam ?? today;

  const handleAdd = (foodId: number) => {
    addEntry.mutate({
      data: { date: targetDate, mealType: defaultMeal, foodId, servings: 1 }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDiaryQueryKey({ date: targetDate }) });
        queryClient.invalidateQueries({ queryKey: ["diary-range"] });
        setLocation(isPlanParam || targetDate !== today ? "/meal-plan" : "/diary");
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
      const res = await authedFetch(
        "/api/foods",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(foodData),
        },
        getToken,
      );
      const created = await res.json();
      handleAdd(created.id);
    } catch {
      // silently fail
    }
  };

  const handlePhotoSelected = async (file: File) => {
    setPhotoState("analyzing");
    try {
      const base64 = await resizeImage(file);
      setPreviewUrl(base64);
      const res = await authedFetch(
        "/api/ai/scan-food",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64: base64 }),
        },
        getToken,
      );
      if (!res.ok) throw new Error("AI scan failed");
      const result: AIScanResult = await res.json();
      setAiResult(result);
      setPhotoState("result");
    } catch {
      setPhotoState("error");
    }
  };

  const handleLogAiFood = async () => {
    if (!aiResult) return;
    const foodData = {
      name: aiResult.name,
      nameRo: aiResult.nameRo,
      calories: Math.round(aiResult.calories),
      protein: Math.round(aiResult.protein * 10) / 10,
      carbs: Math.round(aiResult.carbs * 10) / 10,
      fat: Math.round(aiResult.fat * 10) / 10,
      servingSize: aiResult.servingSize,
      servingUnit: aiResult.servingUnit,
    };
    try {
      const res = await authedFetch(
        "/api/foods",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(foodData),
        },
        getToken,
      );
      const created = await res.json();
      handleAdd(created.id);
      setShowPhotoScanner(false);
    } catch {
      // silently fail
    }
  };

  const resetPhotoScanner = () => {
    setPhotoState("idle");
    setAiResult(null);
    setPreviewUrl(null);
  };

  const confidenceLabel = (c: number) => {
    if (c >= 0.8) return { label: t.addFood.confidenceHigh, color: "text-green-500", icon: <CheckCircle className="w-4 h-4" /> };
    if (c >= 0.5) return { label: t.addFood.confidenceMedium, color: "text-yellow-500", icon: <AlertCircle className="w-4 h-4" /> };
    return { label: t.addFood.confidenceLow, color: "text-red-500", icon: <AlertCircle className="w-4 h-4" /> };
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

      {/* AI Photo Scanner Modal */}
      {showPhotoScanner && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-background rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div>
                <h2 className="font-bold text-lg">{t.addFood.photoScanTitle}</h2>
                <p className="text-sm text-muted-foreground">{t.addFood.photoScanSubtitle}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => { setShowPhotoScanner(false); resetPhotoScanner(); }}>
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="p-5 space-y-4">
              {photoState === "idle" && (
                <div className="space-y-3">
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handlePhotoSelected(e.target.files[0])}
                  />
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handlePhotoSelected(e.target.files[0])}
                  />
                  <Button className="w-full h-14 text-base gap-3" onClick={() => cameraInputRef.current?.click()}>
                    <Camera className="w-5 h-5" />
                    {t.addFood.takePhoto}
                  </Button>
                  <Button variant="outline" className="w-full h-14 text-base gap-3" onClick={() => photoInputRef.current?.click()}>
                    <Search className="w-5 h-5" />
                    {t.addFood.uploadPhoto}
                  </Button>
                </div>
              )}

              {photoState === "analyzing" && (
                <div className="space-y-4">
                  {previewUrl && (
                    <img src={previewUrl} alt="food" className="w-full h-48 object-cover rounded-xl" />
                  )}
                  <div className="flex items-center justify-center gap-3 p-4 bg-muted/40 rounded-xl">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    <p className="font-medium text-sm">{t.addFood.analyzing}</p>
                  </div>
                </div>
              )}

              {photoState === "result" && aiResult && (
                <div className="space-y-4">
                  {previewUrl && (
                    <img src={previewUrl} alt="food" className="w-full h-40 object-cover rounded-xl" />
                  )}
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-primary uppercase tracking-wider">{t.addFood.scanResult}</p>
                        <h3 className="font-bold text-xl mt-0.5">
                          {language === "ro" && aiResult.nameRo ? aiResult.nameRo : aiResult.name}
                        </h3>
                        {language === "ro" && aiResult.nameRo && aiResult.nameRo !== aiResult.name && (
                          <p className="text-xs text-muted-foreground">{aiResult.name}</p>
                        )}
                      </div>
                      <div className={`flex items-center gap-1 text-xs font-medium ${confidenceLabel(aiResult.confidence).color}`}>
                        {confidenceLabel(aiResult.confidence).icon}
                        <span>{confidenceLabel(aiResult.confidence).label}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="bg-muted/50 rounded-lg p-2">
                        <p className="text-lg font-bold text-primary">{Math.round(aiResult.calories)}</p>
                        <p className="text-xs text-muted-foreground">kcal</p>
                      </div>
                      <div className="bg-chart-2/10 rounded-lg p-2">
                        <p className="text-lg font-bold text-chart-2">{Math.round(aiResult.protein)}g</p>
                        <p className="text-xs text-muted-foreground">{t.dashboard.protein}</p>
                      </div>
                      <div className="bg-chart-1/10 rounded-lg p-2">
                        <p className="text-lg font-bold text-chart-1">{Math.round(aiResult.carbs)}g</p>
                        <p className="text-xs text-muted-foreground">{t.dashboard.carbs}</p>
                      </div>
                      <div className="bg-chart-3/10 rounded-lg p-2">
                        <p className="text-lg font-bold text-chart-3">{Math.round(aiResult.fat)}g</p>
                        <p className="text-xs text-muted-foreground">{t.dashboard.fat}</p>
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground text-center">{t.addFood.aiDisclaimer}</p>

                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" onClick={resetPhotoScanner}>
                        {t.addFood.scanAgain}
                      </Button>
                      <Button className="flex-1" onClick={handleLogAiFood} disabled={addEntry.isPending}>
                        <Plus className="w-4 h-4 mr-1" />
                        {t.addFood.logThisFood}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {photoState === "error" && (
                <div className="space-y-4 text-center">
                  <div className="text-4xl">📷</div>
                  <p className="text-muted-foreground text-sm">AI couldn't analyze this photo. Try a clearer image.</p>
                  <Button variant="outline" className="w-full" onClick={resetPhotoScanner}>
                    {t.addFood.scanAgain}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6 max-w-2xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.addFood.title} {mealLabel()}</h1>
          <p className="text-muted-foreground">{t.addFood.subtitle}</p>
        </div>

        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
            <Input
              ref={inputRef}
              className="pl-10 h-12 text-lg"
              placeholder={t.addFood.searchPlaceholder}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setBarcodeState("idle");
                setScannedFood(null);
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 150)}
            />
          </div>
          <Button
            type="button"
            variant={favoritesOnly ? "default" : "outline"}
            className="h-12 px-4 flex-shrink-0 gap-2"
            onClick={() => setFavoritesOnly((v) => !v)}
            aria-pressed={favoritesOnly}
            title={t.favorites.showFavoritesOnly}
          >
            <Star className={`w-5 h-5 ${favoritesOnly ? "fill-current" : ""}`} />
            <span className="hidden sm:inline">{t.favorites.showFavoritesOnly}</span>
          </Button>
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
          <Button
            variant="outline"
            className="h-12 px-4 flex-shrink-0 gap-2 border-primary/40 text-primary hover:bg-primary/5"
            onClick={() => {
              resetPhotoScanner();
              setShowPhotoScanner(true);
            }}
          >
            <Camera className="w-5 h-5" />
            <span className="hidden sm:inline">{t.addFood.scanPhoto}</span>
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

        {/* Food list */}
        {showResults && (
          <div className="space-y-2">
            {isLoading ? (
              <div className="text-center p-8 text-muted-foreground">{t.addFood.searching}</div>
            ) : filteredFoods.length === 0 ? (
              <div className="text-center p-8 bg-muted/50 rounded-xl border border-dashed border-border text-muted-foreground">
                {t.addFood.noResults} "{query}"
              </div>
            ) : (
              <>
                {!query.trim() && (
                  <p className="text-xs text-muted-foreground px-1 pb-1">
                    {language === "ro" ? `${filteredFoods.length} alimente disponibile` : `${filteredFoods.length} foods available`}
                  </p>
                )}
                {query.trim() && (
                  <p className="text-xs text-muted-foreground px-1 pb-1">
                    {language === "ro" ? `${filteredFoods.length} rezultate` : `${filteredFoods.length} results`}
                  </p>
                )}
                {filteredFoods.map(food => {
                  const isFav = favoriteIds.has(food.id);
                  return (
                    <Card key={food.id} className="hover:border-primary/50 transition-colors">
                      <CardContent className="p-4 flex items-center justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold truncate">{foodDisplayName(food, language)}</h3>
                          {language === "ro" && food.nameRo && food.nameRo !== food.name && (
                            <p className="text-xs text-muted-foreground">{food.name}</p>
                          )}
                          <p className="text-sm text-muted-foreground">
                            {food.brand && `${food.brand} • `}{food.servingSize} {food.servingUnit}
                          </p>
                          <p className="text-xs font-medium mt-1">
                            {food.calories} kcal • {food.protein}g P • {food.carbs}g C • {food.fat}g F
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-pressed={isFav}
                            aria-label={isFav ? t.favorites.removeFromFavorites : t.favorites.addToFavorites}
                            title={isFav ? t.favorites.removeFromFavorites : t.favorites.addToFavorites}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => toggleFavorite.mutate({ food, isFavorite: isFav })}
                          >
                            <Star
                              className={`w-5 h-5 ${isFav ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`}
                            />
                          </Button>
                          <Button
                            onClick={() => handleAdd(food.id)}
                            disabled={addEntry.isPending}
                            size="sm"
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            {t.addFood.add}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
