-- ============================================================
-- NutriCare - Supabase Database Schema (Migration Script)
-- ============================================================
-- Chạy script này trong Supabase SQL Editor để tạo toàn bộ
-- bảng và policy cho ứng dụng NutriCare.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ========================
-- 1. CUSTOM ENUM TYPES
-- ========================

DO $$ BEGIN
  CREATE TYPE public.gender AS ENUM ('male', 'female', 'other');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.activity_level AS ENUM ('sedentary', 'light', 'moderate', 'active', 'very_active');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.goal AS ENUM ('lose_weight', 'maintain', 'gain_muscle');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('user', 'admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.account_status AS ENUM ('active', 'banned');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.meal_type AS ENUM ('breakfast', 'lunch', 'dinner', 'snack');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ========================
-- 2. BẢNG PROFILES
-- ========================
-- Mở rộng thông tin từ Supabase Auth (auth.users)
-- Tự động tạo row khi user đăng ký mới thông qua Trigger

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  role public.user_role NOT NULL DEFAULT 'user',
  status public.account_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index cho tìm kiếm nhanh
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at);

-- ========================
-- 3. BẢNG USER_METRICS
-- ========================
-- Chỉ số cơ thể và mục tiêu dinh dưỡng của user
-- Mỗi user chỉ có 1 row (1-1 với profiles)

CREATE TABLE IF NOT EXISTS public.user_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  height_cm NUMERIC(5,1) NOT NULL CHECK (height_cm > 0 AND height_cm < 300),
  weight_kg NUMERIC(5,1) NOT NULL CHECK (weight_kg > 0 AND weight_kg < 500),
  age INTEGER NOT NULL CHECK (age > 0 AND age < 150),
  gender public.gender NOT NULL,
  activity_level public.activity_level NOT NULL DEFAULT 'moderate',
  goal public.goal NOT NULL DEFAULT 'maintain',
  target_weight_kg NUMERIC(5,1) CHECK (target_weight_kg > 0 AND target_weight_kg < 500),
  target_calories INTEGER,
  bmi NUMERIC(4,1),
  bmr NUMERIC(7,1),
  tdee NUMERIC(7,1),
  protein_g NUMERIC(5,1),
  carb_g NUMERIC(5,1),
  fat_g NUMERIC(5,1),
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_metrics_user_id ON public.user_metrics(user_id);

-- ========================
-- 4. BẢNG BODY_LOGS
-- ========================
-- Lịch sử cập nhật cân nặng để vẽ biểu đồ theo dõi

CREATE TABLE IF NOT EXISTS public.body_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  weight_kg NUMERIC(5,1) NOT NULL CHECK (weight_kg > 0),
  bmi NUMERIC(4,1) NOT NULL,
  note TEXT,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_body_logs_user_id ON public.body_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_body_logs_logged_at ON public.body_logs(logged_at);

-- ========================
-- 5. BẢNG WATER_LOGS
-- ========================
-- Theo dõi lượng nước uống hàng ngày

CREATE TABLE IF NOT EXISTS public.water_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  glasses INTEGER NOT NULL DEFAULT 0 CHECK (glasses >= 0),
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, log_date) -- Mỗi user chỉ có 1 row/ngày
);

CREATE INDEX IF NOT EXISTS idx_water_logs_user_date ON public.water_logs(user_id, log_date);

-- ========================
-- 6. BẢNG FOODS
-- ========================
-- Cơ sở dữ liệu thực phẩm (Admin quản lý)

CREATE TABLE IF NOT EXISTS public.foods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  calories NUMERIC(6,1) NOT NULL CHECK (calories >= 0),
  protein_g NUMERIC(5,1) NOT NULL DEFAULT 0 CHECK (protein_g >= 0),
  carb_g NUMERIC(5,1) NOT NULL DEFAULT 0 CHECK (carb_g >= 0),
  fat_g NUMERIC(5,1) NOT NULL DEFAULT 0 CHECK (fat_g >= 0),
  serving_size TEXT NOT NULL DEFAULT '100g',
  category TEXT NOT NULL DEFAULT 'Khác',
  image_url TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_foods_category ON public.foods(category);
CREATE INDEX IF NOT EXISTS idx_foods_name ON public.foods(name);

-- ========================
-- 7. BẢNG MEAL_PLANS
-- ========================
-- Gói thực đơn mẫu do Admin tạo

CREATE TABLE IF NOT EXISTS public.meal_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  target_calories INTEGER NOT NULL CHECK (target_calories > 0),
  goal public.goal NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meal_plans_goal ON public.meal_plans(goal);
CREATE INDEX IF NOT EXISTS idx_meal_plans_active ON public.meal_plans(is_active);

-- ========================
-- 8. BẢNG MEAL_PLAN_ITEMS
-- ========================
-- Chi tiết các món ăn trong từng gói thực đơn

CREATE TABLE IF NOT EXISTS public.meal_plan_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_plan_id UUID NOT NULL REFERENCES public.meal_plans(id) ON DELETE CASCADE,
  food_id UUID NOT NULL REFERENCES public.foods(id) ON DELETE CASCADE,
  meal_type public.meal_type NOT NULL,
  servings NUMERIC(3,1) NOT NULL DEFAULT 1 CHECK (servings > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meal_plan_items_plan ON public.meal_plan_items(meal_plan_id);
CREATE INDEX IF NOT EXISTS idx_meal_plan_items_food ON public.meal_plan_items(food_id);

-- ========================
-- 9. BẢNG FOOD_LOGS
-- ========================
-- Nhật ký bữa ăn hàng ngày của User

CREATE TABLE IF NOT EXISTS public.food_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  food_id UUID REFERENCES public.foods(id) ON DELETE SET NULL,
  meal_type public.meal_type NOT NULL,
  food_name TEXT NOT NULL,
  calories NUMERIC(6,1) NOT NULL CHECK (calories >= 0),
  protein_g NUMERIC(5,1) NOT NULL DEFAULT 0,
  carb_g NUMERIC(5,1) NOT NULL DEFAULT 0,
  fat_g NUMERIC(5,1) NOT NULL DEFAULT 0,
  servings NUMERIC(3,1) NOT NULL DEFAULT 1,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_food_logs_user_date ON public.food_logs(user_id, log_date);
CREATE INDEX IF NOT EXISTS idx_food_logs_meal_type ON public.food_logs(meal_type);

-- ========================
-- 10. FUNCTIONS & TRIGGERS
-- ========================

-- Function: Tự động tạo profile khi user mới đăng ký
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.raw_user_meta_data ->> 'avatar_url'
  );
  RETURN NEW;
END;
$$;

-- Trigger: Kích hoạt khi có user mới trong auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Function: Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Function: Kiểm tra quyền admin không bị recursion RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Triggers: Auto-update updated_at cho các bảng tương ứng
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_metrics_updated_at ON public.user_metrics;
CREATE TRIGGER update_user_metrics_updated_at
  BEFORE UPDATE ON public.user_metrics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_water_logs_updated_at ON public.water_logs;
CREATE TRIGGER update_water_logs_updated_at
  BEFORE UPDATE ON public.water_logs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_foods_updated_at ON public.foods;
CREATE TRIGGER update_foods_updated_at
  BEFORE UPDATE ON public.foods
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_meal_plans_updated_at ON public.meal_plans;
CREATE TRIGGER update_meal_plans_updated_at
  BEFORE UPDATE ON public.meal_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ========================
-- 11. ROW LEVEL SECURITY (RLS)
-- ========================

-- Bật RLS cho toàn bộ bảng
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.water_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_logs ENABLE ROW LEVEL SECURITY;

-- ---- PROFILES ----
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles"
  ON public.profiles FOR UPDATE
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete profiles" ON public.profiles;
CREATE POLICY "Admins can delete profiles"
  ON public.profiles FOR DELETE
  USING (public.is_admin());

-- ---- USER_METRICS ----
DROP POLICY IF EXISTS "Users can view own metrics" ON public.user_metrics;
CREATE POLICY "Users can view own metrics"
  ON public.user_metrics FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own metrics" ON public.user_metrics;
CREATE POLICY "Users can insert own metrics"
  ON public.user_metrics FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own metrics" ON public.user_metrics;
CREATE POLICY "Users can update own metrics"
  ON public.user_metrics FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all metrics" ON public.user_metrics;
CREATE POLICY "Admins can view all metrics"
  ON public.user_metrics FOR SELECT
  USING (public.is_admin());

-- ---- BODY_LOGS ----
DROP POLICY IF EXISTS "Users can manage own body logs" ON public.body_logs;
CREATE POLICY "Users can manage own body logs"
  ON public.body_logs FOR ALL
  USING (auth.uid() = user_id);

-- ---- WATER_LOGS ----
DROP POLICY IF EXISTS "Users can manage own water logs" ON public.water_logs;
CREATE POLICY "Users can manage own water logs"
  ON public.water_logs FOR ALL
  USING (auth.uid() = user_id);

-- ---- FOODS (Public read, Admin write) ----
DROP POLICY IF EXISTS "Anyone authenticated can view foods" ON public.foods;
CREATE POLICY "Anyone authenticated can view foods"
  ON public.foods FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admins can manage foods" ON public.foods;
CREATE POLICY "Admins can manage foods"
  ON public.foods FOR ALL
  USING (public.is_admin());

-- ---- MEAL_PLANS (Public read active, Admin write) ----
DROP POLICY IF EXISTS "Anyone authenticated can view active meal plans" ON public.meal_plans;
CREATE POLICY "Anyone authenticated can view active meal plans"
  ON public.meal_plans FOR SELECT
  USING (auth.role() = 'authenticated' AND is_active = TRUE);

DROP POLICY IF EXISTS "Admins can manage meal plans" ON public.meal_plans;
CREATE POLICY "Admins can manage meal plans"
  ON public.meal_plans FOR ALL
  USING (public.is_admin());

-- ---- MEAL_PLAN_ITEMS ----
DROP POLICY IF EXISTS "Anyone authenticated can view meal plan items" ON public.meal_plan_items;
CREATE POLICY "Anyone authenticated can view meal plan items"
  ON public.meal_plan_items FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admins can manage meal plan items" ON public.meal_plan_items;
CREATE POLICY "Admins can manage meal plan items"
  ON public.meal_plan_items FOR ALL
  USING (public.is_admin());

-- ---- FOOD_LOGS ----
DROP POLICY IF EXISTS "Users can manage own food logs" ON public.food_logs;
CREATE POLICY "Users can manage own food logs"
  ON public.food_logs FOR ALL
  USING (auth.uid() = user_id);

-- ========================
-- 12. SEED DATA - Dữ liệu mẫu thực phẩm Việt Nam
-- ========================

CREATE UNIQUE INDEX IF NOT EXISTS idx_foods_name_unique ON public.foods(name);

INSERT INTO public.foods (name, description, calories, protein_g, carb_g, fat_g, serving_size, category) VALUES
  -- Cơm & Ngũ cốc
  ('Cơm trắng', 'Cơm gạo trắng nấu chín', 130, 2.7, 28, 0.3, '1 chén (100g)', 'Ngũ cốc'),
  ('Phở bò', 'Phở bò truyền thống', 450, 25, 55, 10, '1 tô (400ml)', 'Ngũ cốc'),
  ('Bánh mì thịt', 'Bánh mì Việt Nam kẹp thịt', 350, 15, 40, 14, '1 ổ', 'Ngũ cốc'),
  ('Bún chả', 'Bún chả Hà Nội', 480, 28, 50, 16, '1 phần', 'Ngũ cốc'),
  ('Xôi đậu xanh', 'Xôi nếp đậu xanh', 220, 6, 38, 5, '1 phần (150g)', 'Ngũ cốc'),

  -- Thịt & Protein
  ('Ức gà luộc', 'Thịt ức gà luộc không da', 165, 31, 0, 3.6, '100g', 'Thịt'),
  ('Thịt heo nạc', 'Thịt heo nạc vai luộc', 143, 26, 0, 3.5, '100g', 'Thịt'),
  ('Cá hồi nướng', 'Cá hồi phi lê nướng', 208, 20, 0, 13, '100g', 'Hải sản'),
  ('Tôm hấp', 'Tôm sú hấp', 99, 21, 0.2, 1.1, '100g', 'Hải sản'),
  ('Trứng gà luộc', 'Trứng gà luộc chín', 155, 13, 1.1, 11, '2 quả', 'Trứng'),
  ('Đậu hũ chiên', 'Đậu hũ (tofu) chiên vàng', 180, 12, 5, 13, '100g', 'Đậu'),

  -- Rau củ
  ('Rau muống xào', 'Rau muống xào tỏi', 80, 3, 8, 4, '1 đĩa (150g)', 'Rau củ'),
  ('Bông cải xanh luộc', 'Bông cải xanh (broccoli) luộc', 55, 3.7, 11, 0.6, '1 chén (150g)', 'Rau củ'),
  ('Cà rốt', 'Cà rốt tươi', 41, 0.9, 10, 0.2, '1 củ (100g)', 'Rau củ'),
  ('Khoai lang', 'Khoai lang luộc', 86, 1.6, 20, 0.1, '1 củ (100g)', 'Rau củ'),
  ('Salad trộn', 'Rau trộn (xà lách, cà chua, dưa leo)', 45, 2, 8, 0.5, '1 đĩa (200g)', 'Rau củ'),

  -- Trái cây
  ('Chuối', 'Chuối chín', 89, 1.1, 23, 0.3, '1 quả (120g)', 'Trái cây'),
  ('Táo', 'Táo tươi', 52, 0.3, 14, 0.2, '1 quả (150g)', 'Trái cây'),
  ('Cam', 'Cam tươi', 47, 0.9, 12, 0.1, '1 quả (150g)', 'Trái cây'),
  ('Dưa hấu', 'Dưa hấu tươi', 30, 0.6, 8, 0.2, '1 miếng (200g)', 'Trái cây'),

  -- Đồ uống & Snack
  ('Sữa tươi không đường', 'Sữa bò tươi nguyên chất', 61, 3.2, 4.8, 3.3, '1 ly (200ml)', 'Đồ uống'),
  ('Sữa chua Hy Lạp', 'Greek yogurt không đường', 100, 17, 6, 0.7, '1 hộp (170g)', 'Đồ uống'),
  ('Hạt điều', 'Hạt điều rang muối', 553, 18, 30, 44, '100g', 'Hạt'),
  ('Granola bar', 'Thanh ngũ cốc dinh dưỡng', 190, 4, 28, 7, '1 thanh (40g)', 'Snack')
ON CONFLICT (name) DO NOTHING;
