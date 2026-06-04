// Re-export all types for convenient imports
export type {
  Gender,
  ActivityLevel,
  Goal,
  UserRole,
  AccountStatus,
  MealType,
  Profile,
  ProfileInsert,
  ProfileUpdate,
  UserMetrics,
  UserMetricsInsert,
  UserMetricsUpdate,
  BodyLog,
  BodyLogInsert,
  WaterLog,
  WaterLogInsert,
  Food,
  FoodInsert,
  FoodUpdate,
  MealPlan,
  MealPlanInsert,
  MealPlanUpdate,
  MealPlanItem,
  MealPlanItemInsert,
  FoodLog,
  FoodLogInsert,
  FoodLogWithFood,
  MealPlanItemWithFood,
  MealPlanFull,
  ProfileWithMetrics,
  Database,
} from "./database";

// ---- APP-LEVEL TYPES ----

/** Kết quả tính toán chỉ số cơ thể */
export interface BodyCalculation {
  bmi: number;
  bmiCategory: string;
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinG: number;
  carbG: number;
  fatG: number;
}

/** Dữ liệu cho biểu đồ cân nặng */
export interface WeightChartData {
  date: string;
  weight: number;
}

/** Dữ liệu cho biểu đồ Macro */
export interface MacroChartData {
  name: string;
  value: number;
  color: string;
}

/** Daily summary cho Dashboard */
export interface DailySummary {
  totalCalories: number;
  targetCalories: number;
  totalProtein: number;
  totalCarb: number;
  totalFat: number;
  waterGlasses: number;
  meals: {
    breakfast: FoodLogWithFood[];
    lunch: FoodLogWithFood[];
    dinner: FoodLogWithFood[];
    snack: FoodLogWithFood[];
  };
}

/** Admin stats */
export interface AdminStats {
  totalUsers: number;
  newUsersThisMonth: number;
  totalFoods: number;
  totalMealPlans: number;
  userGrowthData: { month: string; count: number }[];
}

/** Onboarding form data */
export interface OnboardingFormData {
  height_cm: number;
  weight_kg: number;
  age: number;
  gender: Gender;
  activity_level: ActivityLevel;
  goal: Goal;
  target_weight_kg: number;
}

/** API Response wrapper */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

import type { FoodLogWithFood, Gender, ActivityLevel, Goal } from "./database";
