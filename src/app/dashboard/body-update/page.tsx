"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { createClient } from "@/lib/supabase/client";
import { calculateBMI, getBMICategory, getBMIColor } from "@/lib/calculations";
import { formatDate, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import type { BodyLog } from "@/types/database";
import {
  Scale,
  TrendingDown,
  TrendingUp,
  Minus,
  Loader2,
  Activity,
  Calendar,
  StickyNote,
} from "lucide-react";

export default function BodyUpdatePage() {
  const { profile, metrics } = useAuth();
  const supabase = createClient();

  const [bodyLogs, setBodyLogs] = useState<BodyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  // Form
  const [weightKg, setWeightKg] = useState("");
  const [note, setNote] = useState("");

  const loadLogs = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from("body_logs")
        .select("*")
        .eq("user_id", profile.id)
        .order("logged_at", { ascending: false })
        .limit(30);
      setBodyLogs(data || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [profile, supabase]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !metrics || !weightKg) return;
    setSaving(true);
    setSuccess(false);

    try {
      const weight = parseFloat(weightKg);
      const heightM = Number(metrics.height_cm) / 100;
      const bmi = calculateBMI(weight, heightM * 100);

      // Insert body log
      const { data: newLog, error: logErr } = await supabase
        .from("body_logs")
        .insert({
          user_id: profile.id,
          weight_kg: weight,
          bmi,
          note: note || null,
        })
        .select()
        .single();

      if (logErr) throw logErr;

      // Update user_metrics
      await supabase
        .from("user_metrics")
        .update({ weight_kg: weight, bmi })
        .eq("user_id", profile.id);

      if (newLog) {
        setBodyLogs((prev) => [newLog, ...prev]);
      }

      setWeightKg("");
      setNote("");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  }

  const currentWeight = metrics?.weight_kg ?? 0;
  const currentBMI = metrics?.bmi ?? 0;
  const heightCm = metrics?.height_cm ?? 170;

  // Compute trend
  const prevLog = bodyLogs[1];
  const latestLog = bodyLogs[0];
  const weightDiff =
    prevLog && latestLog
      ? Number(latestLog.weight_kg) - Number(prevLog.weight_kg)
      : 0;

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <Loader2 className="w-5 h-5 animate-spin text-fresh-500" />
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
            <Scale className="w-6 h-6 text-fresh-500" />
            Cập nhật Chỉ số Cơ thể
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Theo dõi sự thay đổi cân nặng theo thời gian
          </p>
        </div>

        {/* Current stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <Scale className="w-5 h-5 text-fresh-500 mb-1" />
              <span className="text-2xl font-bold">
                {formatNumber(Number(currentWeight))}
              </span>
              <span className="text-xs text-muted-foreground">Cân nặng (kg)</span>
            </CardContent>
          </Card>
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <Activity className="w-5 h-5 text-energy-500 mb-1" />
              <span className={`text-2xl font-bold ${getBMIColor(Number(currentBMI))}`}>
                {Number(currentBMI).toFixed(1)}
              </span>
              <span className="text-xs text-muted-foreground">
                BMI · {getBMICategory(Number(currentBMI))}
              </span>
            </CardContent>
          </Card>
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              {weightDiff > 0 ? (
                <TrendingUp className="w-5 h-5 text-energy-500 mb-1" />
              ) : weightDiff < 0 ? (
                <TrendingDown className="w-5 h-5 text-fresh-500 mb-1" />
              ) : (
                <Minus className="w-5 h-5 text-gray-400 mb-1" />
              )}
              <span className="text-2xl font-bold">
                {weightDiff > 0 ? "+" : ""}
                {weightDiff === 0 ? "—" : weightDiff.toFixed(1)}
              </span>
              <span className="text-xs text-muted-foreground">Thay đổi (kg)</span>
            </CardContent>
          </Card>
        </div>

        {/* Update form */}
        <Card className="glass-card rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg">Ghi nhận cân nặng hôm nay</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cân nặng (kg)</Label>
                  <Input
                    type="number"
                    step={0.1}
                    min={20}
                    max={300}
                    placeholder={String(Number(currentWeight))}
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    required
                  />
                  {weightKg && (
                    <p className="text-xs text-muted-foreground">
                      BMI mới:{" "}
                      <strong>
                        {calculateBMI(parseFloat(weightKg), heightCm).toFixed(1)}
                      </strong>{" "}
                      ({getBMICategory(calculateBMI(parseFloat(weightKg), heightCm))})
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Ghi chú (tùy chọn)</Label>
                  <Input
                    placeholder="VD: Sau tập gym..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button type="submit" disabled={saving || !weightKg} className="gap-2">
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Scale className="w-4 h-4" />
                  )}
                  Cập nhật
                </Button>
                <AnimatePresence>
                  {success && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-sm text-fresh-600 font-medium"
                    >
                      ✓ Đã cập nhật thành công!
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* History */}
        <Card className="glass-card rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5 text-fresh-500" />
              Lịch sử cập nhật
            </CardTitle>
          </CardHeader>
          <CardContent>
            {bodyLogs.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">
                Chưa có dữ liệu cập nhật nào
              </p>
            ) : (
              <div className="space-y-2">
                {bodyLogs.map((log, idx) => {
                  const prev = bodyLogs[idx + 1];
                  const diff = prev
                    ? Number(log.weight_kg) - Number(prev.weight_kg)
                    : 0;

                  return (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="flex items-center justify-between p-3 rounded-xl border hover:bg-gray-50/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-fresh-100 flex items-center justify-center text-sm font-bold text-fresh-700">
                          {Number(log.weight_kg).toFixed(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">
                              {Number(log.weight_kg).toFixed(1)} kg
                            </span>
                            {diff !== 0 && (
                              <span
                                className={`text-xs font-medium ${
                                  diff > 0 ? "text-energy-500" : "text-fresh-500"
                                }`}
                              >
                                {diff > 0 ? "+" : ""}
                                {diff.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>BMI: {Number(log.bmi).toFixed(1)}</span>
                            {log.note && (
                              <>
                                <span>·</span>
                                <span className="flex items-center gap-0.5">
                                  <StickyNote className="w-3 h-3" />
                                  {log.note}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(log.logged_at)}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
