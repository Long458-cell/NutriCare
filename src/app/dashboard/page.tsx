"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useAppStore } from "@/stores/app-store";
import { MetricCard } from "@/components/dashboard/metric-card";
import { CalorieProgressBar } from "@/components/dashboard/calorie-progress";
import { WeightChart } from "@/components/dashboard/weight-chart";
import { MacroChart } from "@/components/dashboard/macro-chart";
import { WaterTracker } from "@/components/dashboard/water-tracker";
import { createClient } from "@/lib/supabase/client";
import { getTodayISO, formatShortDate } from "@/lib/utils";
import { getBMICategory, getBMIColor, getGoalLabel } from "@/lib/calculations";
import type { WeightChartData, MacroChartData } from "@/types";
import type { BodyLog, FoodLog } from "@/types/database";
import { Activity, Scale, Target, Flame, Loader2, Leaf } from "lucide-react";

export default function DashboardPage() {
  const { profile, metrics } = useAuth();
  const supabase = createClient();

  const { waterGlasses, setWaterGlasses } = useAppStore();

  const [bodyLogs, setBodyLogs] = useState<BodyLog[]>([]);
  const [todayMeals, setTodayMeals] = useState<FoodLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [waterLoading, setWaterLoading] = useState(false);

  const loadDashboardData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);

    try {
      const today = getTodayISO();

      const [bodyRes, mealsRes, waterRes] = await Promise.all([
        supabase
          .from("body_logs")
          .select("*")
          .eq("user_id", profile.id)
          .order("logged_at", { ascending: true })
          .limit(30),
        supabase
          .from("food_logs")
          .select("*")
          .eq("user_id", profile.id)
          .eq("log_date", today)
          .order("created_at", { ascending: true }),
        supabase
          .from("water_logs")
          .select("*")
          .eq("user_id", profile.id)
          .eq("log_date", today)
          .single(),
      ]);

      setBodyLogs(bodyRes.data || []);
      setTodayMeals(mealsRes.data || []);
      setWaterGlasses(waterRes.data?.glasses || 0);
    } catch {
      // Silent fail for dashboard load
    } finally {
      setLoading(false);
    }
  }, [profile, supabase, setWaterGlasses]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  async function handleWaterUpdate(glasses: number) {
    if (!profile) return;
    setWaterLoading(true);
    setWaterGlasses(glasses);

    try {
      await supabase.from("water_logs").upsert(
        {
          user_id: profile.id,
          glasses,
          log_date: getTodayISO(),
        },
        { onConflict: "user_id,log_date" }
      );
    } catch {
      // Revert on error
    } finally {
      setWaterLoading(false);
    }
  }

  // Computed values
  const totalCalories = todayMeals.reduce((sum, m) => sum + Number(m.calories), 0);
  const totalProtein = todayMeals.reduce((sum, m) => sum + Number(m.protein_g), 0);
  const totalCarb = todayMeals.reduce((sum, m) => sum + Number(m.carb_g), 0);
  const totalFat = todayMeals.reduce((sum, m) => sum + Number(m.fat_g), 0);

  const targetCalories = metrics?.target_calories || 2000;
  const targetProtein = metrics?.protein_g || 150;
  const targetCarb = metrics?.carb_g || 250;
  const targetFat = metrics?.fat_g || 55;

  const weightChartData: WeightChartData[] = bodyLogs.map((log) => ({
    date: formatShortDate(log.logged_at),
    weight: Number(log.weight_kg),
  }));

  const macroData: MacroChartData[] = [
    { name: "Protein", value: Math.round(totalProtein), color: "#3b82f6" },
    { name: "Carb", value: Math.round(totalCarb), color: "#22c55e" },
    { name: "Fat", value: Math.round(totalFat), color: "#f97316" },
  ];

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center animate-pulse">
            <Leaf className="w-6 h-6 text-white" />
          </div>
          <Loader2 className="w-5 h-5 animate-spin text-fresh-500" />
          <p className="text-sm text-muted-foreground">Đang tải dữ liệu...</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Chào {profile?.full_name?.split(" ").pop() || "bạn"} 👋
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Đây là tình trạng sức khỏe của bạn hôm nay.
          </p>
        </div>

        {/* Calorie Progress */}
        <CalorieProgressBar consumed={totalCalories} target={targetCalories} />

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="BMI"
            value={metrics?.bmi ? Number(metrics.bmi).toFixed(1) : "--"}
            subtitle={metrics?.bmi ? getBMICategory(Number(metrics.bmi)) : undefined}
            icon={Activity}
            colorClass="bg-fresh-100 text-fresh-600"
            delay={0}
          />
          <MetricCard
            title="Cân nặng"
            value={metrics?.weight_kg ? `${Number(metrics.weight_kg)} kg` : "--"}
            subtitle={
              metrics?.target_weight_kg
                ? `Mục tiêu: ${Number(metrics.target_weight_kg)} kg`
                : undefined
            }
            icon={Scale}
            colorClass="bg-blue-100 text-blue-600"
            delay={0.1}
          />
          <MetricCard
            title="TDEE"
            value={metrics?.tdee ? `${Number(metrics.tdee).toLocaleString()} kcal` : "--"}
            subtitle="Năng lượng tiêu hao/ngày"
            icon={Flame}
            colorClass="bg-energy-100 text-energy-600"
            delay={0.2}
          />
          <MetricCard
            title="Mục tiêu"
            value={metrics?.goal ? getGoalLabel(metrics.goal) : "--"}
            subtitle={
              metrics?.target_calories
                ? `${Number(metrics.target_calories).toLocaleString()} kcal/ngày`
                : undefined
            }
            icon={Target}
            colorClass="bg-purple-100 text-purple-600"
            delay={0.3}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <WeightChart data={weightChartData} />
          <MacroChart
            data={macroData}
            consumed={{ protein: totalProtein, carb: totalCarb, fat: totalFat }}
            target={{ protein: targetProtein, carb: targetCarb, fat: targetFat }}
          />
        </div>

        {/* Water Tracker + Today's meals */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <WaterTracker
            glasses={waterGlasses}
            onUpdate={handleWaterUpdate}
            loading={waterLoading}
          />

          {/* Today's logged meals summary */}
          <div className="lg:col-span-2">
            <div className="glass-card rounded-2xl p-5">
              <h3 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
                🍽️ Bữa ăn hôm nay
              </h3>
              {todayMeals.length > 0 ? (
                <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar">
                  {todayMeals.map((meal) => (
                    <div
                      key={meal.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-fresh-100 flex items-center justify-center text-xs">
                          {meal.meal_type === "breakfast"
                            ? "🌅"
                            : meal.meal_type === "lunch"
                            ? "☀️"
                            : meal.meal_type === "dinner"
                            ? "🌙"
                            : "🍪"}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{meal.food_name}</p>
                          <p className="text-xs text-muted-foreground">
                            P: {Number(meal.protein_g)}g · C: {Number(meal.carb_g)}g · F:{" "}
                            {Number(meal.fat_g)}g
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-energy-600">
                        {Number(meal.calories)} kcal
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <p>Bạn chưa ghi chép bữa ăn nào hôm nay.</p>
                  <p className="mt-1">
                    Hãy vào{" "}
                    <span className="text-fresh-600 font-medium">Ghi chép bữa ăn</span> để bắt
                    đầu!
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
