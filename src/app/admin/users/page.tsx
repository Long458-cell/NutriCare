"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { motion } from "framer-motion";
import type { Profile, UserMetrics } from "@/types/database";
import {
  Users,
  Search,
  ShieldCheck,
  Ban,
  CheckCircle2,
  Eye,
  Loader2,
  UserCircle,
  X,
} from "lucide-react";

interface UserWithMetrics extends Profile {
  user_metrics?: UserMetrics | null;
}

export default function AdminUsersPage() {
  const { profile: adminProfile } = useAuth();
  const supabase = createClient();

  const [users, setUsers] = useState<UserWithMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserWithMetrics | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (!profiles) {
        setUsers([]);
        return;
      }

      // Load metrics for all users
      const userIds = profiles.map((p) => p.id);
      const { data: allMetrics } = await supabase
        .from("user_metrics")
        .select("*")
        .in("user_id", userIds);

      const metricsMap = new Map<string, UserMetrics>();
      (allMetrics || []).forEach((m) => metricsMap.set(m.user_id, m));

      setUsers(
        profiles.map((p) => ({
          ...p,
          user_metrics: metricsMap.get(p.id) || null,
        }))
      );
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function toggleBan(userId: string, currentStatus: string) {
    if (userId === adminProfile?.id) return; // can't ban yourself
    setActionLoading(userId);
    try {
      const newStatus = currentStatus === "active" ? "banned" : "active";
      await supabase
        .from("profiles")
        .update({ status: newStatus })
        .eq("id", userId);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, status: newStatus } : u))
      );
    } catch {
      // silent
    } finally {
      setActionLoading(null);
    }
  }

  function viewDetail(user: UserWithMetrics) {
    setSelectedUser(user);
    setDetailOpen(true);
  }

  const filteredUsers = users.filter(
    (u) =>
      u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex items-center justify-center min-h-[60vh]">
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
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-energy-500" />
            Quản lý Người dùng
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {filteredUsers.length} người dùng trong hệ thống
          </p>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên hoặc email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Users Table */}
        <Card className="glass-card rounded-2xl overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50/50">
                    <th className="text-left p-3 font-medium text-muted-foreground">
                      Người dùng
                    </th>
                    <th className="text-left p-3 font-medium text-muted-foreground">
                      Vai trò
                    </th>
                    <th className="text-left p-3 font-medium text-muted-foreground">
                      Trạng thái
                    </th>
                    <th className="text-left p-3 font-medium text-muted-foreground">
                      Onboarding
                    </th>
                    <th className="text-left p-3 font-medium text-muted-foreground">
                      Ngày tạo
                    </th>
                    <th className="text-right p-3 font-medium text-muted-foreground">
                      Hành động
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user, idx) => (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.03 }}
                      className="border-b last:border-0 hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-fresh-100 flex items-center justify-center text-xs font-bold text-fresh-700">
                            {user.full_name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium">{user.full_name}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        {user.role === "admin" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium bg-energy-100 text-energy-700 px-2 py-0.5 rounded-full">
                            <ShieldCheck className="w-3 h-3" /> Admin
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-muted-foreground">
                            User
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        {user.status === "active" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-fresh-600">
                            <CheckCircle2 className="w-3 h-3" /> Hoạt động
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-500">
                            <Ban className="w-3 h-3" /> Bị khoá
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={`text-xs ${
                            user.user_metrics?.onboarding_completed
                              ? "text-fresh-600"
                              : "text-muted-foreground"
                          }`}
                        >
                          {user.user_metrics?.onboarding_completed
                            ? "Hoàn thành"
                            : "Chưa hoàn thành"}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="text-xs text-muted-foreground">
                          {formatDate(user.created_at)}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => viewDetail(user)}
                            title="Xem chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          {user.role !== "admin" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => toggleBan(user.id, user.status)}
                              disabled={actionLoading === user.id}
                              title={
                                user.status === "active"
                                  ? "Khoá tài khoản"
                                  : "Mở khoá tài khoản"
                              }
                            >
                              {actionLoading === user.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : user.status === "active" ? (
                                <Ban className="w-4 h-4 text-red-400 hover:text-red-600" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4 text-fresh-400 hover:text-fresh-600" />
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
              {filteredUsers.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <UserCircle className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p>Không tìm thấy người dùng nào</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* User Detail Dialog */}
        <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserCircle className="w-5 h-5 text-fresh-500" />
                Chi tiết Người dùng
              </DialogTitle>
              <DialogDescription>Thông tin hồ sơ và chỉ số cơ thể</DialogDescription>
            </DialogHeader>

            {selectedUser && (
              <div className="space-y-4 mt-2">
                {/* Basic info */}
                <div className="space-y-2">
                  <DetailRow label="Họ tên" value={selectedUser.full_name} />
                  <DetailRow label="Email" value={selectedUser.email} />
                  <DetailRow
                    label="Vai trò"
                    value={selectedUser.role === "admin" ? "Admin" : "User"}
                  />
                  <DetailRow
                    label="Trạng thái"
                    value={
                      selectedUser.status === "active" ? "Hoạt động" : "Bị khoá"
                    }
                  />
                  <DetailRow label="Ngày tạo" value={formatDate(selectedUser.created_at)} />
                </div>

                {/* Metrics */}
                {selectedUser.user_metrics && (
                  <>
                    <div className="border-t pt-3">
                      <p className="text-sm font-semibold mb-2">Chỉ số cơ thể</p>
                      <div className="grid grid-cols-2 gap-2">
                        <DetailRow
                          label="Chiều cao"
                          value={`${Number(selectedUser.user_metrics.height_cm)} cm`}
                        />
                        <DetailRow
                          label="Cân nặng"
                          value={`${Number(selectedUser.user_metrics.weight_kg)} kg`}
                        />
                        <DetailRow
                          label="BMI"
                          value={Number(selectedUser.user_metrics.bmi || 0).toFixed(1)}
                        />
                        <DetailRow
                          label="TDEE"
                          value={`${Math.round(Number(selectedUser.user_metrics.tdee || 0))} kcal`}
                        />
                        <DetailRow
                          label="Tuổi"
                          value={String(selectedUser.user_metrics.age)}
                        />
                        <DetailRow
                          label="Giới tính"
                          value={
                            selectedUser.user_metrics.gender === "male"
                              ? "Nam"
                              : selectedUser.user_metrics.gender === "female"
                                ? "Nữ"
                                : "Khác"
                          }
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setDetailOpen(false)}>
                Đóng
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardShell>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
