// ============================================================
// NutriCare - Database Types (Supabase Schema)
// ============================================================
// Đây là file định nghĩa toàn bộ kiểu dữ liệu tương ứng với
// các bảng trong Supabase PostgreSQL Database.
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// ---- ENUM TYPES ----

export type Gender = "male" | "female" | "other";

export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "very_active";

export type Goal = "lose_weight" | "maintain" | "gain_muscle";

export type UserRole = "user" | "admin";

export type AccountStatus = "active" | "banned";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

// ---- TABLE TYPES ----

/**
 * Bảng profiles: Mở rộng thông tin user từ Supabase Auth
 * Liên kết 1-1 với auth.users qua id
 */
export interface Profile {
  id: string; // UUID, FK -> auth.users.id
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  status: AccountStatus;
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

/**
 * Bảng user_metrics: Thông tin chỉ số cơ thể ban đầu (Onboarding)
 * Liên kết 1-1 với profiles
 */
export interface UserMetrics {
  id: string; // UUID
  user_id: string; // FK -> profiles.id
  height_cm: number; // Chiều cao (cm)
  weight_kg: number; // Cân nặng hiện tại (kg)
  age: number;
  gender: Gender;
  activity_level: ActivityLevel;
  goal: Goal;
  target_weight_kg: number | null; // Cân nặng mục tiêu
  target_calories: number | null; // Lượng Calo mục tiêu/ngày (auto-calculated)
  bmi: number | null;
  bmr: number | null;
  tdee: number | null;
  protein_g: number | null; // Macro: Protein (g)
  carb_g: number | null; // Macro: Carb (g)
  fat_g: number | null; // Macro: Fat (g)
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Bảng body_logs: Lịch sử cập nhật cân nặng theo thời gian
 * Dùng để vẽ biểu đồ theo dõi cân nặng
 */
export interface BodyLog {
  id: string; // UUID
  user_id: string; // FK -> profiles.id
  weight_kg: number;
  bmi: number;
  note: string | null;
  logged_at: string; // timestamptz - ngày ghi nhận
  created_at: string;
}

/**
 * Bảng water_logs: Theo dõi lượng nước uống hàng ngày
 */
export interface WaterLog {
  id: string; // UUID
  user_id: string; // FK -> profiles.id
  glasses: number; // Số ly nước (mỗi ly ~ 250ml)
  log_date: string; // date - ngày ghi nhận
  created_at: string;
  updated_at: string;
}

/**
 * Bảng foods: Cơ sở dữ liệu thực phẩm (Admin quản lý)
 * Chứa thông tin dinh dưỡng của từng món ăn
 */
export interface Food {
  id: string; // UUID
  name: string;
  description: string | null;
  calories: number; // kcal per serving
  protein_g: number;
  carb_g: number;
  fat_g: number;
  serving_size: string; // e.g. "100g", "1 chén", "1 quả"
  category: string; // e.g. "Thịt", "Rau củ", "Trái cây", "Ngũ cốc"
  image_url: string | null;
  created_by: string | null; // FK -> profiles.id (Admin who created)
  created_at: string;
  updated_at: string;
}

/**
 * Bảng meal_plans: Gói thực đơn mẫu (Admin tạo)
 * Ví dụ: "Thực đơn giảm cân 1500 kcal"
 */
export interface MealPlan {
  id: string; // UUID
  name: string;
  description: string | null;
  target_calories: number; // Tổng Calo mục tiêu của thực đơn
  goal: Goal; // Phù hợp với mục tiêu nào
  is_active: boolean;
  created_by: string | null; // FK -> profiles.id
  created_at: string;
  updated_at: string;
}

/**
 * Bảng meal_plan_items: Chi tiết từng món trong gói thực đơn
 * Liên kết N-N giữa meal_plans và foods
 */
export interface MealPlanItem {
  id: string; // UUID
  meal_plan_id: string; // FK -> meal_plans.id
  food_id: string; // FK -> foods.id
  meal_type: MealType; // Bữa sáng/trưa/tối/phụ
  servings: number; // Số phần ăn
  created_at: string;
}

/**
 * Bảng food_logs: Nhật ký bữa ăn của người dùng
 * User ghi lại những gì đã ăn trong ngày
 */
export interface FoodLog {
  id: string; // UUID
  user_id: string; // FK -> profiles.id
  food_id: string | null; // FK -> foods.id (null nếu người dùng tự nhập)
  meal_type: MealType;
  food_name: string; // Tên món (tự nhập hoặc từ DB)
  calories: number;
  protein_g: number;
  carb_g: number;
  fat_g: number;
  servings: number;
  log_date: string; // date
  created_at: string;
}

// ---- INSERT TYPES (cho form tạo mới) ----

export type ProfileInsert = Omit<Profile, "created_at" | "updated_at">;
export type UserMetricsInsert = Omit<UserMetrics, "id" | "created_at" | "updated_at">;
export type BodyLogInsert = Omit<BodyLog, "id" | "created_at">;
export type WaterLogInsert = Omit<WaterLog, "id" | "created_at" | "updated_at">;
export type FoodInsert = Omit<Food, "id" | "created_at" | "updated_at">;
export type MealPlanInsert = Omit<MealPlan, "id" | "created_at" | "updated_at">;
export type MealPlanItemInsert = Omit<MealPlanItem, "id" | "created_at">;
export type FoodLogInsert = Omit<FoodLog, "id" | "created_at">;

// ---- UPDATE TYPES (cho form cập nhật) ----

export type ProfileUpdate = Partial<Omit<Profile, "id" | "created_at">>;
export type UserMetricsUpdate = Partial<Omit<UserMetrics, "id" | "user_id" | "created_at">>;
export type FoodUpdate = Partial<Omit<Food, "id" | "created_at">>;
export type MealPlanUpdate = Partial<Omit<MealPlan, "id" | "created_at">>;

// ---- VIEW / JOIN TYPES (cho hiển thị phức tạp) ----

/** Food log kèm thông tin food từ bảng foods */
export interface FoodLogWithFood extends FoodLog {
  food?: Food | null;
}

/** Meal plan item kèm thông tin food */
export interface MealPlanItemWithFood extends MealPlanItem {
  food: Food;
}

/** Meal plan đầy đủ kèm danh sách items */
export interface MealPlanFull extends MealPlan {
  items: MealPlanItemWithFood[];
}

/** Profile kèm chỉ số cơ thể */
export interface ProfileWithMetrics extends Profile {
  user_metrics: UserMetrics | null;
}

// ---- SUPABASE DATABASE TYPE (Master) ----

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
      };
      user_metrics: {
        Row: UserMetrics;
        Insert: UserMetricsInsert;
        Update: UserMetricsUpdate;
      };
      body_logs: {
        Row: BodyLog;
        Insert: BodyLogInsert;
        Update: never;
      };
      water_logs: {
        Row: WaterLog;
        Insert: WaterLogInsert;
        Update: Partial<WaterLog>;
      };
      foods: {
        Row: Food;
        Insert: FoodInsert;
        Update: FoodUpdate;
      };
      meal_plans: {
        Row: MealPlan;
        Insert: MealPlanInsert;
        Update: MealPlanUpdate;
      };
      meal_plan_items: {
        Row: MealPlanItem;
        Insert: MealPlanItemInsert;
        Update: never;
      };
      food_logs: {
        Row: FoodLog;
        Insert: FoodLogInsert;
        Update: Partial<FoodLog>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      gender: Gender;
      activity_level: ActivityLevel;
      goal: Goal;
      user_role: UserRole;
      account_status: AccountStatus;
      meal_type: MealType;
    };
  };
}
