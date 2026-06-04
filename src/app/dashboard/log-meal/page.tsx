"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useAppStore } from "@/stores/app-store";
import { createClient } from "@/lib/supabase/client";
import { getTodayISO, formatNumber } from "@/lib/utils";
import { getMealTypeLabel } from "@/lib/calculations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import type { Food, FoodLog, MealType } from "@/types/database";
import {
  PlusCircle,
  Search,
  Utensils,
  Trash2,
  Loader2,
  UtensilsCrossed,
  Flame,
} from "lucide-react";

export default function LogMealPage() {
  const { profile, metrics } = useAuth();
  const supabase = createClient();
  const { addFoodLog } = useAppStore();

  const [foods, setFoods] = useState<Food[]>([]);
  const [todayLogs, setTodayLogs] = useState<FoodLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [servings, setServings] = useState("1");

  // Manual entry
  const [manualMode, setManualMode] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualCalories, setManualCalories] = useState("");
  const [manualProtein, setManualProtein] = useState("0");
  const [manualCarb, setManualCarb] = useState("0");
  const [manualFat, setManualFat] = useState("0");

  const loadData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);

    try {
      const today = getTodayISO();
      const [foodsRes, logsRes] = await Promise.all([
        supabase.from("foods").select("*").order("name"),
        supabase
          .from("food_logs")
          .select("*")
          .eq("user_id", profile.id)
          .eq("log_date", today)
          .order("created_at", { ascending: true }),
      ]);

      setFoods(foodsRes.data || []);
      setTodayLogs(logsRes.data || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [profile, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openDialog() {
    setDialogOpen(true);
    setSelectedFood(null);
    setSearchQuery("");
    setServings("1");
    setManualMode(false);
    setManualName("");
    setManualCalories("");
    setManualProtein("0");
    setManualCarb("0");
    setManualFat("0");
  }

  const filteredFoods = foods.filter(
    (f) =>
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  async function handleLogMeal() {
    if (!profile) return;
    setSaving(true);

    try {
      const today = getTodayISO();
      const servNum = parseFloat(servings) || 1;

      let logData;

      if (manualMode) {
        if (!manualName || !manualCalories) return;
        logData = {
          user_id: profile.id,
          food_id: null,
          meal_type: mealType,
          food_name: manualName,
          calories: parseFloat(manualCalories) * servNum,
          protein_g: parseFloat(manualProtein || "0") * servNum,
          carb_g: parseFloat(manualCarb || "0") * servNum,
          fat_g: parseFloat(manualFat || "0") * servNum,
          servings: servNum,
          log_date: today,
        };
      } else {
        if (!selectedFood) return;
        logData = {
          user_id: profile.id,
          food_id: selectedFood.id,
          meal_type: mealType,
          food_name: selectedFood.name,
          calories: Number(selectedFood.calories) * servNum,
          protein_g: Number(selectedFood.protein_g) * servNum,
          carb_g: Number(selectedFood.carb_g) * servNum,
          fat_g: Number(selectedFood.fat_g) * servNum,
          servings: servNum,
          log_date: today,
        };
      }

      const { data, error } = await supabase
        .from("food_logs")
        .insert(logData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setTodayLogs((prev) => [...prev, data]);
        addFoodLog(data);
      }

      setDialogOpen(false);
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteLog(logId: string) {
    try {
      await supabase.from("food_logs").delete().eq("id", logId);
      setTodayLogs((prev) => prev.filter((l) => l.id !== logId));
    } catch {
      // silent
    }
  }

  // Computed totals
  const totalCalories = todayLogs.reduce((s, m) => s + Number(m.calories), 0);
  const totalProtein = todayLogs.reduce((s, m) => s + Number(m.protein_g), 0);
  const totalCarb = todayLogs.reduce((s, m) => s + Number(m.carb_g), 0);
  const totalFat = todayLogs.reduce((s, m) => s + Number(m.fat_g), 0);
  const targetCal = metrics?.target_calories || 2000;

  // Group by meal type
  const grouped = todayLogs.reduce(
    (acc, log) => {
      const type = log.meal_type as MealType;
      if (!acc[type]) acc[type] = [];
      acc[type].push(log);
      return acc;
    },
    {} as Record<MealType, FoodLog[]>
  );

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-5 h-5 animate-spin text-fresh-500" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <PlusCircle className="w-6 h-6 text-fresh-500" />
              Ghi chép Bữa ăn
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Ghi lại những gì bạn đã ăn hôm nay
            </p>
          </div>
          <Button onClick={openDialog} className="gap-2">
            <PlusCircle className="w-4 h-4" />
            Thêm bữa ăn
          </Button>
        </div>

        {/* Daily summary bar */}
        <Card className="glass-card rounded-2xl">
          <CardContent className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-energy-500" />
                <span className="font-semibold">
                  {formatNumber(totalCalories)} / {formatNumber(targetCal)} kcal
                </span>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <span className="text-blue-600">
                  P: <strong>{Math.round(totalProtein)}g</strong>
                </span>
                <span className="text-fresh-600">
                  C: <strong>{Math.round(totalCarb)}g</strong>
                </span>
                <span className="text-energy-600">
                  F: <strong>{Math.round(totalFat)}g</strong>
                </span>
              </div>
            </div>
            {/* Progress bar */}
            <div className="h-2 rounded-full bg-gray-200 mt-3">
              <div
                className="h-full rounded-full bg-gradient-to-r from-fresh-400 to-fresh-500 transition-all duration-500"
                style={{
                  width: `${Math.min(100, (totalCalories / targetCal) * 100)}%`,
                }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Meal Groups */}
        {(["breakfast", "lunch", "dinner", "snack"] as MealType[]).map((type) => {
          const meals = grouped[type] || [];
          if (meals.length === 0) return null;

          const groupCal = meals.reduce((s, m) => s + Number(m.calories), 0);

          return (
            <motion.div
              key={type}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    {getMealTypeLabel(type)}
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {formatNumber(groupCal)} kcal
                  </span>
                </div>
                <div className="space-y-2">
                  <AnimatePresence>
                    {meals.map((meal) => (
                      <motion.div
                        key={meal.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="flex items-center justify-between p-3 rounded-xl bg-white border hover:shadow-md transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-fresh-100 flex items-center justify-center">
                            <UtensilsCrossed className="w-4 h-4 text-fresh-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{meal.food_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {Number(meal.servings) > 1
                                ? `${Number(meal.servings)} phần · `
                                : ""}
                              P: {Number(meal.protein_g)}g · C: {Number(meal.carb_g)}g · F:{" "}
                              {Number(meal.fat_g)}g
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold text-energy-600">
                            {Number(meal.calories)} kcal
                          </span>
                          <button
                            onClick={() => handleDeleteLog(meal.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          );
        })}

        {todayLogs.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <Utensils className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg">Chưa có bữa ăn nào được ghi chép</p>
            <p className="text-sm mt-1">
              Nhấn <strong>Thêm bữa ăn</strong> để bắt đầu theo dõi dinh dưỡng
            </p>
          </div>
        )}

        {/* Add Meal Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Thêm bữa ăn</DialogTitle>
              <DialogDescription>
                Chọn món từ danh sách hoặc nhập tự do
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 mt-2">
              {/* Meal type */}
              <div className="space-y-2">
                <Label>Bữa ăn</Label>
                <Select
                  value={mealType}
                  onValueChange={(v) => setMealType(v as MealType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="breakfast">🌅 Bữa sáng</SelectItem>
                    <SelectItem value="lunch">☀️ Bữa trưa</SelectItem>
                    <SelectItem value="dinner">🌙 Bữa tối</SelectItem>
                    <SelectItem value="snack">🍪 Bữa phụ</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Toggle mode */}
              <div className="flex gap-2">
                <Button
                  variant={!manualMode ? "default" : "outline"}
                  size="sm"
                  onClick={() => setManualMode(false)}
                  className="flex-1"
                >
                  Chọn từ danh sách
                </Button>
                <Button
                  variant={manualMode ? "default" : "outline"}
                  size="sm"
                  onClick={() => setManualMode(true)}
                  className="flex-1"
                >
                  Nhập tự do
                </Button>
              </div>

              {!manualMode ? (
                <>
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm món ăn..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  {/* Food list */}
                  <div className="max-h-[200px] overflow-y-auto space-y-1 custom-scrollbar">
                    {filteredFoods.map((food) => (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => setSelectedFood(food)}
                        className={`w-full text-left p-2.5 rounded-xl border transition-all text-sm ${
                          selectedFood?.id === food.id
                            ? "border-fresh-500 bg-fresh-50"
                            : "border-transparent hover:bg-gray-50"
                        }`}
                      >
                        <span className="font-medium">{food.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">
                          {Number(food.calories)} kcal · {food.serving_size}
                        </span>
                      </button>
                    ))}
                    {filteredFoods.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        Không tìm thấy. Thử nhập tự do.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* Manual entry fields */}
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label>Tên món</Label>
                      <Input
                        placeholder="VD: Cơm sườn bì"
                        value={manualName}
                        onChange={(e) => setManualName(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>Calo (kcal)</Label>
                        <Input
                          type="number"
                          placeholder="500"
                          value={manualCalories}
                          onChange={(e) => setManualCalories(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Protein (g)</Label>
                        <Input
                          type="number"
                          placeholder="20"
                          value={manualProtein}
                          onChange={(e) => setManualProtein(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Carb (g)</Label>
                        <Input
                          type="number"
                          placeholder="60"
                          value={manualCarb}
                          onChange={(e) => setManualCarb(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Fat (g)</Label>
                        <Input
                          type="number"
                          placeholder="15"
                          value={manualFat}
                          onChange={(e) => setManualFat(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Number of servings */}
              <div className="space-y-1">
                <Label>Số phần ăn</Label>
                <Input
                  type="number"
                  value={servings}
                  onChange={(e) => setServings(e.target.value)}
                  min={0.5}
                  step={0.5}
                />
              </div>
            </div>

            <DialogFooter className="mt-4">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Huỷ
              </Button>
              <Button
                onClick={handleLogMeal}
                disabled={
                  saving ||
                  (!manualMode && !selectedFood) ||
                  (manualMode && (!manualName || !manualCalories))
                }
                className="gap-2"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PlusCircle className="w-4 h-4" />
                )}
                Ghi nhận
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardShell>
  );
}
