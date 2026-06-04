"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import type { MacroChartData } from "@/types";
import { PieChartIcon } from "lucide-react";

interface MacroChartProps {
  data: MacroChartData[];
  consumed: { protein: number; carb: number; fat: number };
  target: { protein: number; carb: number; fat: number };
}

export function MacroChart({ data, consumed, target }: MacroChartProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
    >
      <Card className="glass-card rounded-2xl">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <PieChartIcon className="w-5 h-5 text-energy-500" />
            <CardTitle className="text-base">Phân bổ Macro hôm nay</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col lg:flex-row items-center gap-4">
            {/* Pie Chart */}
            <div className="h-[200px] w-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e5e7eb",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                      padding: "8px 12px",
                    }}
                    formatter={(value: number) => [`${value}g`, ""]}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: "12px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Macro breakdown */}
            <div className="flex-1 space-y-3 w-full">
              {[
                {
                  label: "Protein",
                  consumed: consumed.protein,
                  target: target.protein,
                  color: "bg-blue-500",
                  bgColor: "bg-blue-100",
                },
                {
                  label: "Carb",
                  consumed: consumed.carb,
                  target: target.carb,
                  color: "bg-fresh-500",
                  bgColor: "bg-fresh-100",
                },
                {
                  label: "Fat",
                  consumed: consumed.fat,
                  target: target.fat,
                  color: "bg-energy-500",
                  bgColor: "bg-energy-100",
                },
              ].map((macro) => {
                const pct = macro.target > 0 ? Math.min(100, Math.round((macro.consumed / macro.target) * 100)) : 0;
                return (
                  <div key={macro.label}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="font-medium">{macro.label}</span>
                      <span className="text-muted-foreground">
                        {Math.round(macro.consumed)}g / {Math.round(macro.target)}g
                      </span>
                    </div>
                    <div className={`h-2 rounded-full ${macro.bgColor}`}>
                      <div
                        className={`h-full rounded-full ${macro.color} transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
