// ============================================================
// NutriCare - Body Metrics Calculation Utilities
// ============================================================
// Các hàm tính toán chỉ số cơ thể: BMI, BMR, TDEE, Macro
// Sử dụng công thức Mifflin-St Jeor (chuẩn y khoa)
// ============================================================

import type { ActivityLevel, Gender, Goal } from "@/types/database";
import type { BodyCalculation } from "@/types";

// ---- ACTIVITY LEVEL MULTIPLIER ----
// Hệ số vận động theo Harris-Benedict

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2, // Ít vận động (ngồi văn phòng)
  light: 1.375, // Vận động nhẹ (1-3 ngày/tuần)
  moderate: 1.55, // Vận động vừa (3-5 ngày/tuần)
  active: 1.725, // Vận động nhiều (6-7 ngày/tuần)
  very_active: 1.9, // Vận động rất nhiều (2x/ngày, VĐV)
};

// ---- CALORIE ADJUSTMENT BASED ON GOAL ----
// Điều chỉnh lượng Calo dựa vào mục tiêu

const GOAL_CALORIE_ADJUSTMENTS: Record<Goal, number> = {
  lose_weight: -500, // Thâm hụt 500 kcal/ngày (giảm ~0.5kg/tuần)
  maintain: 0, // Giữ nguyên
  gain_muscle: 300, // Thặng dư 300 kcal/ngày (tăng cơ từ từ)
};

// ---- MACRO RATIOS BASED ON GOAL ----
// Tỉ lệ phân bổ Macro (% tổng Calo)

const MACRO_RATIOS: Record<Goal, { protein: number; carb: number; fat: number }> = {
  lose_weight: { protein: 0.35, carb: 0.35, fat: 0.30 }, // Ưu tiên protein để giữ cơ
  maintain: { protein: 0.25, carb: 0.50, fat: 0.25 }, // Cân bằng
  gain_muscle: { protein: 0.30, carb: 0.45, fat: 0.25 }, // Protein + Carb cao
};

/**
 * Tính BMI (Body Mass Index)
 * Công thức: BMI = weight(kg) / height(m)²
 */
export function calculateBMI(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

/**
 * Phân loại BMI theo tiêu chuẩn WHO (áp dụng châu Á)
 */
export function getBMICategory(bmi: number): string {
  if (bmi < 18.5) return "Thiếu cân";
  if (bmi < 23) return "Bình thường";
  if (bmi < 25) return "Thừa cân";
  if (bmi < 30) return "Béo phì độ I";
  return "Béo phì độ II";
}

/**
 * Lấy màu sắc tương ứng cho BMI category (dùng cho UI)
 */
export function getBMIColor(bmi: number): string {
  if (bmi < 18.5) return "text-blue-500";
  if (bmi < 23) return "text-fresh-500";
  if (bmi < 25) return "text-yellow-500";
  if (bmi < 30) return "text-energy-500";
  return "text-red-500";
}

/**
 * Tính BMR (Basal Metabolic Rate) - Tốc độ trao đổi chất cơ bản
 * Công thức Mifflin-St Jeor:
 *   Nam:  BMR = 10 × weight(kg) + 6.25 × height(cm) - 5 × age - 161 + 166
 *         -> BMR = 10 × weight + 6.25 × height - 5 × age + 5
 *   Nữ:   BMR = 10 × weight(kg) + 6.25 × height(cm) - 5 × age - 161
 */
export function calculateBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: Gender
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (gender === "male") {
    return Math.round(base + 5);
  }
  return Math.round(base - 161);
}

/**
 * Tính TDEE (Total Daily Energy Expenditure) - Tổng năng lượng tiêu hao/ngày
 * TDEE = BMR × Activity Multiplier
 */
export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

/**
 * Tính lượng Calo mục tiêu hàng ngày
 * Target Calories = TDEE + Goal Adjustment
 * Đảm bảo không dưới 1200 kcal (ngưỡng an toàn)
 */
export function calculateTargetCalories(tdee: number, goal: Goal): number {
  const target = tdee + GOAL_CALORIE_ADJUSTMENTS[goal];
  return Math.max(1200, Math.round(target));
}

/**
 * Tính phân bổ Macro (Protein, Carb, Fat) theo gram
 * Quy đổi: 1g Protein = 4 kcal, 1g Carb = 4 kcal, 1g Fat = 9 kcal
 */
export function calculateMacros(
  targetCalories: number,
  goal: Goal
): { proteinG: number; carbG: number; fatG: number } {
  const ratios = MACRO_RATIOS[goal];
  return {
    proteinG: Math.round((targetCalories * ratios.protein) / 4),
    carbG: Math.round((targetCalories * ratios.carb) / 4),
    fatG: Math.round((targetCalories * ratios.fat) / 9),
  };
}

/**
 * Master function: Tính toán tất cả chỉ số cơ thể từ thông tin đầu vào
 * Dùng cho Onboarding flow và khi User cập nhật chỉ số
 */
export function calculateAllMetrics(params: {
  weightKg: number;
  heightCm: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  goal: Goal;
}): BodyCalculation {
  const { weightKg, heightCm, age, gender, activityLevel, goal } = params;

  const bmi = calculateBMI(weightKg, heightCm);
  const bmiCategory = getBMICategory(bmi);
  const bmr = calculateBMR(weightKg, heightCm, age, gender);
  const tdee = calculateTDEE(bmr, activityLevel);
  const targetCalories = calculateTargetCalories(tdee, goal);
  const { proteinG, carbG, fatG } = calculateMacros(targetCalories, goal);

  return {
    bmi,
    bmiCategory,
    bmr,
    tdee,
    targetCalories,
    proteinG,
    carbG,
    fatG,
  };
}

/**
 * Tính % tiến trình calo trong ngày
 */
export function calculateCalorieProgress(consumed: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.round((consumed / target) * 100));
}

/**
 * Lấy label tiếng Việt cho Activity Level
 */
export function getActivityLevelLabel(level: ActivityLevel): string {
  const labels: Record<ActivityLevel, string> = {
    sedentary: "Ít vận động",
    light: "Nhẹ nhàng",
    moderate: "Vừa phải",
    active: "Năng động",
    very_active: "Rất năng động",
  };
  return labels[level];
}

/**
 * Lấy label tiếng Việt cho Goal
 */
export function getGoalLabel(goal: Goal): string {
  const labels: Record<Goal, string> = {
    lose_weight: "Giảm cân",
    maintain: "Giữ cân",
    gain_muscle: "Tăng cơ",
  };
  return labels[goal];
}

/**
 * Lấy label tiếng Việt cho Meal Type
 */
export function getMealTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    breakfast: "Bữa sáng",
    lunch: "Bữa trưa",
    dinner: "Bữa tối",
    snack: "Bữa phụ",
  };
  return labels[type] || type;
}

/**
 * Lấy label tiếng Việt cho Gender
 */
export function getGenderLabel(gender: Gender): string {
  const labels: Record<Gender, string> = {
    male: "Nam",
    female: "Nữ",
    other: "Khác",
  };
  return labels[gender];
}
