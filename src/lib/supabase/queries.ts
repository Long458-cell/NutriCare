import { createClient } from "@/lib/supabase/client";
import type {
  Profile,
  ProfileUpdate,
  UserMetrics,
  UserMetricsInsert,
  UserMetricsUpdate,
  BodyLog,
  BodyLogInsert,
  WaterLog,
  Food,
  FoodInsert,
  FoodUpdate,
  FoodLog,
  FoodLogInsert,
  MealPlan,
  MealPlanInsert,
  MealPlanUpdate,
  MealPlanItem,
  MealPlanItemInsert,
  MealPlanFull,
} from "@/types/database";
import { getTodayISO } from "@/lib/utils";

const supabase = createClient();

// ===============================================================
// PROFILES
// ===============================================================

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, updates: ProfileUpdate): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getAllProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function deleteProfile(userId: string): Promise<void> {
  const { error } = await supabase.from("profiles").delete().eq("id", userId);
  if (error) throw error;
}

// ===============================================================
// USER METRICS
// ===============================================================

export async function getUserMetrics(userId: string): Promise<UserMetrics | null> {
  const { data, error } = await supabase
    .from("user_metrics")
    .select("*")
    .eq("user_id", userId)
    .single();
  if (error && error.code !== "PGRST116") throw error; // PGRST116 = no rows
  return data;
}

export async function createUserMetrics(metrics: UserMetricsInsert): Promise<UserMetrics> {
  const { data, error } = await supabase
    .from("user_metrics")
    .insert(metrics)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateUserMetrics(
  userId: string,
  updates: UserMetricsUpdate
): Promise<UserMetrics> {
  const { data, error } = await supabase
    .from("user_metrics")
    .update(updates)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ===============================================================
// BODY LOGS
// ===============================================================

export async function getBodyLogs(
  userId: string,
  limit = 30
): Promise<BodyLog[]> {
  const { data, error } = await supabase
    .from("body_logs")
    .select("*")
    .eq("user_id", userId)
    .order("logged_at", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function createBodyLog(log: BodyLogInsert): Promise<BodyLog> {
  const { data, error } = await supabase
    .from("body_logs")
    .insert(log)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ===============================================================
// WATER LOGS
// ===============================================================

export async function getTodayWaterLog(userId: string): Promise<WaterLog | null> {
  const today = getTodayISO();
  const { data, error } = await supabase
    .from("water_logs")
    .select("*")
    .eq("user_id", userId)
    .eq("log_date", today)
    .single();
  if (error && error.code !== "PGRST116") throw error;
  return data;
}

export async function upsertWaterLog(
  userId: string,
  glasses: number
): Promise<WaterLog> {
  const today = getTodayISO();
  const { data, error } = await supabase
    .from("water_logs")
    .upsert(
      { user_id: userId, glasses, log_date: today },
      { onConflict: "user_id,log_date" }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ===============================================================
// FOODS (ADMIN)
// ===============================================================

export async function getAllFoods(): Promise<Food[]> {
  const { data, error } = await supabase
    .from("foods")
    .select("*")
    .order("category")
    .order("name");
  if (error) throw error;
  return data || [];
}

export async function getFoodsByCategory(category: string): Promise<Food[]> {
  const { data, error } = await supabase
    .from("foods")
    .select("*")
    .eq("category", category)
    .order("name");
  if (error) throw error;
  return data || [];
}

export async function createFood(food: FoodInsert): Promise<Food> {
  const { data, error } = await supabase.from("foods").insert(food).select().single();
  if (error) throw error;
  return data;
}

export async function updateFood(foodId: string, updates: FoodUpdate): Promise<Food> {
  const { data, error } = await supabase
    .from("foods")
    .update(updates)
    .eq("id", foodId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteFood(foodId: string): Promise<void> {
  const { error } = await supabase.from("foods").delete().eq("id", foodId);
  if (error) throw error;
}

// ===============================================================
// FOOD LOGS (USER DAILY MEALS)
// ===============================================================

export async function getTodayFoodLogs(userId: string): Promise<FoodLog[]> {
  const today = getTodayISO();
  const { data, error } = await supabase
    .from("food_logs")
    .select("*")
    .eq("user_id", userId)
    .eq("log_date", today)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getFoodLogsByDate(userId: string, date: string): Promise<FoodLog[]> {
  const { data, error } = await supabase
    .from("food_logs")
    .select("*")
    .eq("user_id", userId)
    .eq("log_date", date)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createFoodLog(log: FoodLogInsert): Promise<FoodLog> {
  const { data, error } = await supabase.from("food_logs").insert(log).select().single();
  if (error) throw error;
  return data;
}

export async function deleteFoodLog(logId: string): Promise<void> {
  const { error } = await supabase.from("food_logs").delete().eq("id", logId);
  if (error) throw error;
}

// ===============================================================
// MEAL PLANS (ADMIN)
// ===============================================================

export async function getMealPlans(): Promise<MealPlan[]> {
  const { data, error } = await supabase
    .from("meal_plans")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getMealPlanFull(planId: string): Promise<MealPlanFull | null> {
  const { data: plan, error: planError } = await supabase
    .from("meal_plans")
    .select("*")
    .eq("id", planId)
    .single();
  if (planError) throw planError;

  const { data: items, error: itemsError } = await supabase
    .from("meal_plan_items")
    .select("*, food:foods(*)")
    .eq("meal_plan_id", planId)
    .order("meal_type");
  if (itemsError) throw itemsError;

  return { ...plan, items: items || [] } as MealPlanFull;
}

export async function getActiveMealPlansByGoal(goal: string): Promise<MealPlan[]> {
  const { data, error } = await supabase
    .from("meal_plans")
    .select("*")
    .eq("goal", goal)
    .eq("is_active", true)
    .order("target_calories");
  if (error) throw error;
  return data || [];
}

export async function createMealPlan(plan: MealPlanInsert): Promise<MealPlan> {
  const { data, error } = await supabase.from("meal_plans").insert(plan).select().single();
  if (error) throw error;
  return data;
}

export async function updateMealPlan(
  planId: string,
  updates: MealPlanUpdate
): Promise<MealPlan> {
  const { data, error } = await supabase
    .from("meal_plans")
    .update(updates)
    .eq("id", planId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteMealPlan(planId: string): Promise<void> {
  const { error } = await supabase.from("meal_plans").delete().eq("id", planId);
  if (error) throw error;
}

export async function addMealPlanItem(item: MealPlanItemInsert): Promise<MealPlanItem> {
  const { data, error } = await supabase
    .from("meal_plan_items")
    .insert(item)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function removeMealPlanItem(itemId: string): Promise<void> {
  const { error } = await supabase.from("meal_plan_items").delete().eq("id", itemId);
  if (error) throw error;
}

// ===============================================================
// ADMIN STATS
// ===============================================================

export async function getAdminStats() {
  const now = new Date();
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [profilesRes, newUsersRes, foodsRes, plansRes] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .gte("created_at", firstDayOfMonth),
    supabase.from("foods").select("id", { count: "exact", head: true }),
    supabase.from("meal_plans").select("id", { count: "exact", head: true }),
  ]);

  return {
    totalUsers: profilesRes.count || 0,
    newUsersThisMonth: newUsersRes.count || 0,
    totalFoods: foodsRes.count || 0,
    totalMealPlans: plansRes.count || 0,
  };
}
