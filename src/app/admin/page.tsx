"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { createClient } from "@/lib/supabase/client";
import { formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ShieldCheck,
  Users,
  Utensils,
  ClipboardList,
  UserPlus,
  Loader2,
} from "lucide-react";

interface Stats {
  totalUsers: number;
  newUsersThisMonth: number;
  totalFoods: number;
  totalMealPlans: number;
}

interface GrowthData {
  month: string;
  count: number;
}

const containerVariant = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const itemVariant = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

export default function AdminDashboardPage() {
  const supabase = createClient();
  const [stats, setStats] = useState<Stats | null>(null);
  const [growth, setGrowth] = useState<GrowthData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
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

        setStats({
          totalUsers: profilesRes.count || 0,
          newUsersThisMonth: newUsersRes.count || 0,
          totalFoods: foodsRes.count || 0,
          totalMealPlans: plansRes.count || 0,
        });

        // Build growth data (last 6 months)
        const { data: allProfiles } = await supabase
          .from("profiles")
          .select("created_at")
          .order("created_at");

        const monthMap: Record<string, number> = {};
        const months: string[] = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          months.push(key);
          monthMap[key] = 0;
        }
        (allProfiles || []).forEach((p) => {
          const d = new Date(p.created_at);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          if (monthMap[key] !== undefined) monthMap[key]++;
        });
        setGrowth(
          months.map((m) => ({
            month: m.split("-")[1] + "/" + m.split("-")[0].slice(2),
            count: monthMap[m],
          }))
        );
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-5 h-5 animate-spin text-fresh-500" />
        </div>
      </DashboardShell>
    );
  }

  const cards = [
    {
      label: "Tổng người dùng",
      value: stats?.totalUsers ?? 0,
      icon: Users,
      color: "text-blue-500",
      bg: "bg-blue-50",
    },
    {
      label: "Mới tháng này",
      value: stats?.newUsersThisMonth ?? 0,
      icon: UserPlus,
      color: "text-fresh-500",
      bg: "bg-fresh-50",
    },
    {
      label: "Thực phẩm",
      value: stats?.totalFoods ?? 0,
      icon: Utensils,
      color: "text-energy-500",
      bg: "bg-energy-50",
    },
    {
      label: "Thực đơn mẫu",
      value: stats?.totalMealPlans ?? 0,
      icon: ClipboardList,
      color: "text-purple-500",
      bg: "bg-purple-50",
    },
  ];

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-energy-500" />
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Tổng quan hệ thống NutriCare
          </p>
        </div>

        {/* Stats Cards */}
        <motion.div
          variants={containerVariant}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {cards.map((c) => (
            <motion.div key={c.label} variants={itemVariant}>
              <Card className="glass-card rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl ${c.bg} flex items-center justify-center`}
                    >
                      <c.icon className={`w-5 h-5 ${c.color}`} />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{formatNumber(c.value)}</p>
                      <p className="text-xs text-muted-foreground">{c.label}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {/* User Growth Chart */}
        <Card className="glass-card rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg">Tăng trưởng người dùng (6 tháng)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={growth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                    }}
                    formatter={(value: number) => [`${value} người dùng`, "Đăng ký"]}
                  />
                  <Bar
                    dataKey="count"
                    fill="#22c55e"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={50}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
