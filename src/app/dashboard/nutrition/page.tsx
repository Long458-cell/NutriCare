"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { createClient } from "@/lib/supabase/client";
import { getGoalLabel, getMealTypeLabel } from "@/lib/calculations";
import { formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import type { Food, MealPlan, MealType } from "@/types/database";
import {
  Apple,
  Loader2,
  Leaf,
  Sun,
  CloudSun,
  Moon,
  Sparkles,
  UtensilsCrossed,
  Flame,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface SuggestedMeal {
  type: MealType;
  icon: React.ReactNode;
  foods: Food[];
  totalCal: number;
}

export default function NutritionPage() {
  const { profile, metrics } = useAuth();
  const supabase = createClient();

  const [allFoods, setAllFoods] = useState<Food[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedMeal, setExpandedMeal] = useState<string | null>("breakfast");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [foodsRes, plansRes] = await Promise.all([
        supabase.from("foods").select("*").order("category").order("name"),
        supabase
          .from("meal_plans")
          .select("*")
          .eq("is_active", true)
          .order("target_calories"),
      ]);

      setAllFoods(foodsRes.data || []);
      setMealPlans(plansRes.data || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Generate simple meal suggestions based on target calories
  const targetCal = metrics?.target_calories || 2000;
  const breakfastCal = Math.round(targetCal * 0.3);
  const lunchCal = Math.round(targetCal * 0.4);
  const dinnerCal = Math.round(targetCal * 0.3);

  function pickFoodsForCalories(foods: Food[], targetCal: number): Food[] {
    const shuffled = [...foods].sort(() => Math.random() - 0.5);
    const picked: Food[] = [];
    let total = 0;

    for (const food of shuffled) {
      if (total + Number(food.calories) <= targetCal + 50) {
        picked.push(food);
        total += Number(food.calories);
      }
      if (picked.length >= 3 || total >= targetCal * 0.85) break;
    }

    return picked;
  }

  const suggestedMeals: SuggestedMeal[] = [
    {
      type: "breakfast",
      icon: <Sun className="w-5 h-5 text-energy-500" />,
      foods: pickFoodsForCalories(allFoods, breakfastCal),
      totalCal: breakfastCal,
    },
    {
      type: "lunch",
      icon: <CloudSun className="w-5 h-5 text-fresh-500" />,
      foods: pickFoodsForCalories(allFoods, lunchCal),
      totalCal: lunchCal,
    },
    {
      type: "dinner",
      icon: <Moon className="w-5 h-5 text-blue-500" />,
      foods: pickFoodsForCalories(allFoods, dinnerCal),
      totalCal: dinnerCal,
    },
  ];

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-5 h-5 animate-spin text-fresh-500" />
          <p className="text-sm text-muted-foreground">Đang tải gợi ý...</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Apple className="w-6 h-6 text-fresh-500" />
            Gợi ý Dinh dưỡng
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Thực đơn gợi ý dựa trên mục tiêu{" "}
            <span className="font-medium text-fresh-600">
              {metrics?.goal ? getGoalLabel(metrics.goal) : "của bạn"}
            </span>{" "}
            — Ngân sách Calo: <span className="font-semibold">{formatNumber(targetCal)} kcal/ngày</span>
          </p>
        </div>

        {/* Calorie budget breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-4"
        >
          {[
            { label: "Bữa sáng", cal: breakfastCal, pct: 30, color: "text-energy-600 bg-energy-50" },
            { label: "Bữa trưa", cal: lunchCal, pct: 40, color: "text-fresh-600 bg-fresh-50" },
            { label: "Bữa tối", cal: dinnerCal, pct: 30, color: "text-blue-600 bg-blue-50" },
          ].map((item) => (
            <div
              key={item.label}
              className={`rounded-2xl p-4 text-center ${item.color}`}
            >
              <p className="text-xs font-medium opacity-80">{item.label}</p>
              <p className="text-lg font-bold">{formatNumber(item.cal)}</p>
              <p className="text-xs opacity-70">kcal (~{item.pct}%)</p>
            </div>
          ))}
        </motion.div>

        {/* Meal Suggestions */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-energy-500" />
            Thực đơn gợi ý hôm nay
          </h2>

          {suggestedMeals.map((meal, idx) => {
            const isExpanded = expandedMeal === meal.type;
            const actualTotal = meal.foods.reduce(
              (s, f) => s + Number(f.calories),
              0
            );

            return (
              <motion.div
                key={meal.type}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card className="glass-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedMeal(isExpanded ? null : meal.type)}
                    className="w-full"
                  >
                    <CardHeader className="pb-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {meal.icon}
                          <CardTitle className="text-base">
                            {getMealTypeLabel(meal.type)}
                          </CardTitle>
                          <span className="text-xs text-muted-foreground bg-gray-100 px-2 py-0.5 rounded-full">
                            ~{formatNumber(meal.totalCal)} kcal
                          </span>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        )}
                      </div>
                    </CardHeader>
                  </button>

                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <CardContent className="pt-4">
                        {meal.foods.length > 0 ? (
                          <div className="space-y-2">
                            {meal.foods.map((food) => (
                              <div
                                key={food.id}
                                className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-fresh-100 flex items-center justify-center">
                                    <UtensilsCrossed className="w-4 h-4 text-fresh-600" />
                                  </div>
                                  <div>
                                    <p className="text-sm font-medium">{food.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {food.serving_size} · P: {Number(food.protein_g)}g · C:{" "}
                                      {Number(food.carb_g)}g · F: {Number(food.fat_g)}g
                                    </p>
                                  </div>
                                </div>
                                <span className="text-sm font-semibold text-energy-600">
                                  {Number(food.calories)} kcal
                                </span>
                              </div>
                            ))}

                            <div className="flex items-center justify-between pt-2 border-t text-sm">
                              <span className="text-muted-foreground flex items-center gap-1">
                                <Flame className="w-4 h-4" />
                                Tổng bữa
                              </span>
                              <span className="font-bold">{formatNumber(actualTotal)} kcal</span>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground text-center py-4">
                            Chưa có dữ liệu thực phẩm. Admin cần thêm món ăn vào hệ thống.
                          </p>
                        )}
                      </CardContent>
                    </motion.div>
                  )}
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Available Meal Plans */}
        {mealPlans.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Leaf className="w-5 h-5 text-fresh-500" />
              Gói Thực đơn mẫu
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mealPlans.map((plan) => (
                <Card key={plan.id} className="glass-card-hover rounded-2xl">
                  <CardContent className="p-5">
                    <h3 className="font-semibold text-foreground">{plan.name}</h3>
                    {plan.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {plan.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-3">
                      <span className="text-xs bg-fresh-100 text-fresh-700 px-2 py-0.5 rounded-full">
                        {formatNumber(plan.target_calories)} kcal
                      </span>
                      <span className="text-xs bg-energy-100 text-energy-700 px-2 py-0.5 rounded-full">
                        {getGoalLabel(plan.goal)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
