"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { createClient } from "@/lib/supabase/client";
import { formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import type { Food } from "@/types/database";
import {
  Utensils,
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Apple,
  X,
} from "lucide-react";

const CATEGORIES = [
  "Thịt",
  "Hải sản",
  "Rau củ",
  "Trái cây",
  "Ngũ cốc",
  "Sữa & Trứng",
  "Đồ uống",
  "Khác",
];

const emptyForm = {
  name: "",
  description: "",
  calories: "",
  protein_g: "",
  carb_g: "",
  fat_g: "",
  serving_size: "",
  category: "Khác",
};

export default function AdminFoodsPage() {
  const { profile } = useAuth();
  const supabase = createClient();

  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<Food | null>(null);
  const [form, setForm] = useState(emptyForm);

  // Delete confirmation
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadFoods = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from("foods")
        .select("*")
        .order("category")
        .order("name");
      setFoods(data || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadFoods();
  }, [loadFoods]);

  function openAdd() {
    setEditingFood(null);
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function openEdit(food: Food) {
    setEditingFood(food);
    setForm({
      name: food.name,
      description: food.description || "",
      calories: String(Number(food.calories)),
      protein_g: String(Number(food.protein_g)),
      carb_g: String(Number(food.carb_g)),
      fat_g: String(Number(food.fat_g)),
      serving_size: food.serving_size,
      category: food.category,
    });
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!profile || !form.name || !form.calories) return;
    setSaving(true);

    try {
      const payload = {
        name: form.name,
        description: form.description || null,
        calories: parseFloat(form.calories),
        protein_g: parseFloat(form.protein_g || "0"),
        carb_g: parseFloat(form.carb_g || "0"),
        fat_g: parseFloat(form.fat_g || "0"),
        serving_size: form.serving_size || "1 phần",
        category: form.category,
      };

      if (editingFood) {
        // Update
        const { data, error } = await supabase
          .from("foods")
          .update(payload)
          .eq("id", editingFood.id)
          .select()
          .single();
        if (error) throw error;
        if (data) {
          setFoods((prev) =>
            prev.map((f) => (f.id === editingFood.id ? data : f))
          );
        }
      } else {
        // Create
        const { data, error } = await supabase
          .from("foods")
          .insert({ ...payload, created_by: profile.id })
          .select()
          .single();
        if (error) throw error;
        if (data) {
          setFoods((prev) => [data, ...prev]);
        }
      }

      setDialogOpen(false);
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await supabase.from("foods").delete().eq("id", deleteId);
      setFoods((prev) => prev.filter((f) => f.id !== deleteId));
      setDeleteId(null);
    } catch {
      // silent
    } finally {
      setDeleting(false);
    }
  }

  const filteredFoods = foods.filter((f) => {
    const matchSearch =
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory =
      filterCategory === "all" || f.category === filterCategory;
    return matchSearch && matchCategory;
  });

  // Group by category
  const grouped = filteredFoods.reduce(
    (acc, food) => {
      if (!acc[food.category]) acc[food.category] = [];
      acc[food.category].push(food);
      return acc;
    },
    {} as Record<string, Food[]>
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
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Utensils className="w-6 h-6 text-energy-500" />
              Quản lý Thực phẩm
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {foods.length} thực phẩm trong cơ sở dữ liệu
            </p>
          </div>
          <Button onClick={openAdd} className="gap-2">
            <Plus className="w-4 h-4" />
            Thêm thực phẩm
          </Button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Tìm thực phẩm..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Danh mục" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Food list by category */}
        {Object.entries(grouped).map(([category, categoryFoods]) => (
          <div key={category} className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              {category} ({categoryFoods.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <AnimatePresence>
                {categoryFoods.map((food) => (
                  <motion.div
                    key={food.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    layout
                  >
                    <Card className="glass-card rounded-xl hover:shadow-md transition-all">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-fresh-100 flex items-center justify-center flex-shrink-0">
                              <Apple className="w-4 h-4 text-fresh-600" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate">
                                {food.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {food.serving_size}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              onClick={() => openEdit(food)}
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-blue-500 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteId(food.id)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {/* Nutrition bar */}
                        <div className="mt-3 flex items-center gap-3 text-xs">
                          <span className="font-semibold text-energy-600">
                            {formatNumber(Number(food.calories))} kcal
                          </span>
                          <span className="text-blue-600">
                            P: {Number(food.protein_g)}g
                          </span>
                          <span className="text-fresh-600">
                            C: {Number(food.carb_g)}g
                          </span>
                          <span className="text-orange-600">
                            F: {Number(food.fat_g)}g
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        ))}

        {filteredFoods.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <Utensils className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>Không tìm thấy thực phẩm nào</p>
          </div>
        )}

        {/* Add / Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingFood ? "Sửa thực phẩm" : "Thêm thực phẩm mới"}
              </DialogTitle>
              <DialogDescription>
                Nhập thông tin dinh dưỡng cho 1 phần ăn
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label>Tên thực phẩm *</Label>
                <Input
                  placeholder="VD: Cơm trắng"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Danh mục</Label>
                  <Select
                    value={form.category}
                    onValueChange={(v) => setForm({ ...form, category: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Khẩu phần</Label>
                  <Input
                    placeholder="VD: 1 chén"
                    value={form.serving_size}
                    onChange={(e) =>
                      setForm({ ...form, serving_size: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Calo (kcal) *</Label>
                  <Input
                    type="number"
                    placeholder="200"
                    value={form.calories}
                    onChange={(e) => setForm({ ...form, calories: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Protein (g)</Label>
                  <Input
                    type="number"
                    placeholder="10"
                    value={form.protein_g}
                    onChange={(e) =>
                      setForm({ ...form, protein_g: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Carb (g)</Label>
                  <Input
                    type="number"
                    placeholder="30"
                    value={form.carb_g}
                    onChange={(e) => setForm({ ...form, carb_g: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Fat (g)</Label>
                  <Input
                    type="number"
                    placeholder="5"
                    value={form.fat_g}
                    onChange={(e) => setForm({ ...form, fat_g: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Mô tả</Label>
                <Input
                  placeholder="Mô tả ngắn (tùy chọn)"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Huỷ
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving || !form.name || !form.calories}
                className="gap-2"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                {editingFood ? "Cập nhật" : "Thêm"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Xác nhận xoá</DialogTitle>
              <DialogDescription>
                Bạn có chắc chắn muốn xoá thực phẩm này? Hành động này không thể
                hoàn tác.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-4">
              <Button variant="outline" onClick={() => setDeleteId(null)}>
                Huỷ
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={deleting}
                className="gap-2"
              >
                {deleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                Xoá
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardShell>
  );
}
