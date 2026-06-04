"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import { calculateAllMetrics } from "@/lib/calculations";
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
import type { Gender, ActivityLevel, Goal } from "@/types/database";
import {
  Leaf,
  Ruler,
  Weight,
  Calendar,
  Users,
  Activity,
  Target,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

interface StepData {
  height_cm: string;
  weight_kg: string;
  age: string;
  gender: Gender | "";
  activity_level: ActivityLevel | "";
  goal: Goal | "";
  target_weight_kg: string;
}

const STEPS = [
  { title: "Chiều cao & Cân nặng", icon: Ruler, description: "Cho chúng tôi biết thông số cơ bản" },
  { title: "Tuổi & Giới tính", icon: Users, description: "Để tính toán chính xác hơn" },
  { title: "Mức độ vận động", icon: Activity, description: "Bạn vận động nhiều hay ít?" },
  { title: "Mục tiêu", icon: Target, description: "Bạn muốn đạt được gì?" },
];

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 200 : -200,
    opacity: 0,
  }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({
    x: direction < 0 ? 200 : -200,
    opacity: 0,
  }),
};

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();
  const { setMetrics } = useAuthStore();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState<StepData>({
    height_cm: "",
    weight_kg: "",
    age: "",
    gender: "",
    activity_level: "",
    goal: "",
    target_weight_kg: "",
  });

  function updateField(field: keyof StepData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError("");
  }

  function validateStep(): boolean {
    switch (step) {
      case 0: {
        const h = parseFloat(formData.height_cm);
        const w = parseFloat(formData.weight_kg);
        if (!h || h < 50 || h > 250) { setError("Chiều cao phải từ 50-250 cm"); return false; }
        if (!w || w < 20 || w > 300) { setError("Cân nặng phải từ 20-300 kg"); return false; }
        return true;
      }
      case 1: {
        const a = parseInt(formData.age);
        if (!a || a < 10 || a > 120) { setError("Tuổi phải từ 10-120"); return false; }
        if (!formData.gender) { setError("Vui lòng chọn giới tính"); return false; }
        return true;
      }
      case 2:
        if (!formData.activity_level) { setError("Vui lòng chọn mức độ vận động"); return false; }
        return true;
      case 3:
        if (!formData.goal) { setError("Vui lòng chọn mục tiêu"); return false; }
        return true;
      default:
        return true;
    }
  }

  function goNext() {
    if (!validateStep()) return;
    setDirection(1);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setDirection(-1);
    setError("");
    setStep((s) => Math.max(s - 1, 0));
  }

  async function handleSubmit() {
    if (!validateStep()) return;
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("Không tìm thấy người dùng");

      const heightCm = parseFloat(formData.height_cm);
      const weightKg = parseFloat(formData.weight_kg);
      const age = parseInt(formData.age);
      const gender = formData.gender as Gender;
      const activityLevel = formData.activity_level as ActivityLevel;
      const goal = formData.goal as Goal;
      const targetWeight = formData.target_weight_kg
        ? parseFloat(formData.target_weight_kg)
        : weightKg;

      // Calculate all body metrics
      const calc = calculateAllMetrics({
        weightKg,
        heightCm,
        age,
        gender,
        activityLevel,
        goal,
      });

      // Upsert user metrics
      const { data: metricsData, error: dbError } = await supabase
        .from("user_metrics")
        .upsert(
          {
            user_id: user.id,
            height_cm: heightCm,
            weight_kg: weightKg,
            age,
            gender,
            activity_level: activityLevel,
            goal,
            target_weight_kg: targetWeight,
            target_calories: calc.targetCalories,
            bmi: calc.bmi,
            bmr: calc.bmr,
            tdee: calc.tdee,
            protein_g: calc.proteinG,
            carb_g: calc.carbG,
            fat_g: calc.fatG,
            onboarding_completed: true,
          },
          { onConflict: "user_id" }
        )
        .select()
        .single();

      if (dbError) throw dbError;

      // Also create initial body log
      await supabase.from("body_logs").insert({
        user_id: user.id,
        weight_kg: weightKg,
        bmi: calc.bmi,
        note: "Chỉ số khởi đầu từ Onboarding",
        logged_at: new Date().toISOString(),
      });

      if (metricsData) {
        setMetrics(metricsData);
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message ?? "Đã xảy ra lỗi";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold">
              Nutri<span className="text-fresh-500">Care</span>
            </span>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={s.title} className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                  i < step
                    ? "bg-fresh-500 text-white"
                    : i === step
                    ? "bg-fresh-500 text-white scale-110 shadow-lg shadow-fresh-200"
                    : "bg-gray-200 text-gray-400"
                }`}
              >
                {i < step ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={`w-8 h-0.5 transition-colors duration-300 ${
                    i < step ? "bg-fresh-500" : "bg-gray-200"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Form Card */}
        <div className="glass-card rounded-2xl p-8 overflow-hidden">
          {/* Step title */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-fresh-100 text-fresh-600 mb-3">
              {(() => { const Icon = STEPS[step].icon; return <Icon className="w-6 h-6" />; })()}
            </div>
            <h2 className="text-xl font-bold text-foreground">{STEPS[step].title}</h2>
            <p className="text-sm text-muted-foreground mt-1">{STEPS[step].description}</p>
          </div>

          {/* Animated Step Content */}
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="min-h-[180px]"
            >
              {step === 0 && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="height">Chiều cao (cm)</Label>
                    <div className="relative">
                      <Ruler className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="height"
                        type="number"
                        placeholder="165"
                        value={formData.height_cm}
                        onChange={(e) => updateField("height_cm", e.target.value)}
                        className="pl-10"
                        min={50}
                        max={250}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="weight">Cân nặng (kg)</Label>
                    <div className="relative">
                      <Weight className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="weight"
                        type="number"
                        placeholder="65"
                        value={formData.weight_kg}
                        onChange={(e) => updateField("weight_kg", e.target.value)}
                        className="pl-10"
                        min={20}
                        max={300}
                        step={0.1}
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="age">Tuổi</Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="age"
                        type="number"
                        placeholder="25"
                        value={formData.age}
                        onChange={(e) => updateField("age", e.target.value)}
                        className="pl-10"
                        min={10}
                        max={120}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Giới tính</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={(v) => updateField("gender", v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn giới tính" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Nam</SelectItem>
                        <SelectItem value="female">Nữ</SelectItem>
                        <SelectItem value="other">Khác</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  {[
                    { value: "sedentary", label: "Ít vận động", desc: "Ngồi văn phòng, ít đi lại" },
                    { value: "light", label: "Nhẹ nhàng", desc: "Tập nhẹ 1-3 ngày/tuần" },
                    { value: "moderate", label: "Vừa phải", desc: "Tập 3-5 ngày/tuần" },
                    { value: "active", label: "Năng động", desc: "Tập nặng 6-7 ngày/tuần" },
                    { value: "very_active", label: "Rất năng động", desc: "VĐV, tập 2 lần/ngày" },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => updateField("activity_level", item.value)}
                      className={`w-full text-left p-3 rounded-xl border-2 transition-all duration-200 ${
                        formData.activity_level === item.value
                          ? "border-fresh-500 bg-fresh-50 shadow-sm"
                          : "border-gray-200 hover:border-fresh-300 hover:bg-gray-50"
                      }`}
                    >
                      <span className="font-medium text-sm">{item.label}</span>
                      <span className="block text-xs text-muted-foreground mt-0.5">
                        {item.desc}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="space-y-3">
                    {[
                      {
                        value: "lose_weight",
                        label: "🔥 Giảm cân",
                        desc: "Giảm mỡ, thon gọn hơn",
                        color: "border-energy-500 bg-energy-50",
                      },
                      {
                        value: "maintain",
                        label: "⚖️ Giữ cân",
                        desc: "Duy trì vóc dáng hiện tại",
                        color: "border-blue-500 bg-blue-50",
                      },
                      {
                        value: "gain_muscle",
                        label: "💪 Tăng cơ",
                        desc: "Tăng cơ bắp, mạnh mẽ hơn",
                        color: "border-fresh-500 bg-fresh-50",
                      },
                    ].map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => updateField("goal", item.value)}
                        className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${
                          formData.goal === item.value
                            ? `${item.color} shadow-sm`
                            : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                        }`}
                      >
                        <span className="font-semibold text-base">{item.label}</span>
                        <span className="block text-sm text-muted-foreground mt-0.5">
                          {item.desc}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="targetWeight">Cân nặng mục tiêu (kg) — tuỳ chọn</Label>
                    <Input
                      id="targetWeight"
                      type="number"
                      placeholder="60"
                      value={formData.target_weight_kg}
                      onChange={(e) => updateField("target_weight_kg", e.target.value)}
                      min={30}
                      max={200}
                      step={0.1}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Error */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl border border-red-200 mt-4"
            >
              {error}
            </motion.div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-6">
            <Button
              variant="ghost"
              onClick={goBack}
              disabled={step === 0}
              className="gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              Quay lại
            </Button>

            {step < STEPS.length - 1 ? (
              <Button onClick={goNext} className="gap-1">
                Tiếp tục
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={loading} className="gap-2">
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Hoàn tất
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
