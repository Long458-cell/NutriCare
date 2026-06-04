"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { calculateCalorieProgress } from "@/lib/calculations";
import { formatNumber } from "@/lib/utils";
import { Flame } from "lucide-react";

interface CalorieProgressProps {
  consumed: number;
  target: number;
}

export function CalorieProgressBar({ consumed, target }: CalorieProgressProps) {
  const progress = calculateCalorieProgress(consumed, target);
  const remaining = Math.max(0, target - consumed);
  const isOver = consumed > target;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <Card className="glass-card rounded-2xl overflow-hidden">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-energy-500" />
              <CardTitle className="text-base">Calo hôm nay</CardTitle>
            </div>
            <span className="text-sm text-muted-foreground">
              {formatNumber(consumed)} / {formatNumber(target)} kcal
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <Progress
            value={progress}
            className="h-3"
            indicatorClassName={
              isOver
                ? "bg-gradient-to-r from-red-400 to-red-500"
                : progress >= 80
                ? "bg-gradient-to-r from-energy-400 to-energy-500"
                : "bg-gradient-to-r from-fresh-400 to-fresh-500"
            }
          />
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {isOver ? (
                <span className="text-red-500 font-medium">
                  Vượt {formatNumber(consumed - target)} kcal
                </span>
              ) : (
                <>Còn lại: <span className="font-medium text-foreground">{formatNumber(remaining)} kcal</span></>
              )}
            </span>
            <span
              className={`font-bold ${
                isOver ? "text-red-500" : progress >= 80 ? "text-energy-500" : "text-fresh-500"
              }`}
            >
              {progress}%
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
