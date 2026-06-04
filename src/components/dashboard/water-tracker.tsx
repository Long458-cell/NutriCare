"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Droplets, Plus, Minus } from "lucide-react";

interface WaterTrackerProps {
  glasses: number;
  onUpdate: (glasses: number) => void;
  loading?: boolean;
}

const GOAL_GLASSES = 8; // 8 ly = 2 lít

export function WaterTracker({ glasses, onUpdate, loading }: WaterTrackerProps) {
  const [animating, setAnimating] = useState(false);
  const progress = Math.min(100, (glasses / GOAL_GLASSES) * 100);

  function handleAdd() {
    setAnimating(true);
    onUpdate(glasses + 1);
    setTimeout(() => setAnimating(false), 400);
  }

  function handleRemove() {
    if (glasses > 0) {
      onUpdate(glasses - 1);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
    >
      <Card className="glass-card rounded-2xl">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Droplets className="w-5 h-5 text-blue-500" />
            <CardTitle className="text-base">Theo dõi Nước uống</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center">
            {/* Water glass visualization */}
            <div className="relative w-28 h-36 mb-4">
              {/* Glass outline */}
              <div className="absolute inset-0 rounded-b-3xl rounded-t-xl border-2 border-blue-200 overflow-hidden bg-blue-50/30">
                {/* Water fill */}
                <motion.div
                  className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-blue-500 to-blue-300 rounded-b-2xl"
                  animate={{ height: `${progress}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
                {/* Bubbles animation on add */}
                {animating && (
                  <>
                    <motion.div
                      className="absolute w-2 h-2 bg-white/40 rounded-full"
                      initial={{ bottom: "10%", left: "30%", opacity: 1 }}
                      animate={{ bottom: "80%", opacity: 0 }}
                      transition={{ duration: 0.8 }}
                    />
                    <motion.div
                      className="absolute w-1.5 h-1.5 bg-white/30 rounded-full"
                      initial={{ bottom: "15%", left: "60%", opacity: 1 }}
                      animate={{ bottom: "70%", opacity: 0 }}
                      transition={{ duration: 0.6, delay: 0.1 }}
                    />
                  </>
                )}
              </div>
              {/* Glass count */}
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl font-bold text-blue-700 drop-shadow-sm">
                  {glasses}
                </span>
              </div>
            </div>

            {/* Info text */}
            <p className="text-sm text-muted-foreground mb-3">
              {glasses}/{GOAL_GLASSES} ly ({glasses * 250}ml / {GOAL_GLASSES * 250}ml)
            </p>

            {/* Progress bar */}
            <div className="w-full h-2 bg-blue-100 rounded-full mb-4">
              <motion.div
                className="h-full bg-blue-500 rounded-full"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>

            {/* Controls */}
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={handleRemove}
                disabled={glasses <= 0 || loading}
                className="rounded-full h-10 w-10"
              >
                <Minus className="w-4 h-4" />
              </Button>
              <Button
                onClick={handleAdd}
                disabled={loading}
                className="rounded-full h-12 w-12 bg-blue-500 hover:bg-blue-600 shadow-lg shadow-blue-200"
              >
                <Plus className="w-5 h-5" />
              </Button>
              <div className="w-10" /> {/* Spacer for symmetry */}
            </div>

            {glasses >= GOAL_GLASSES && (
              <motion.p
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-fresh-600 font-medium text-sm mt-3"
              >
                🎉 Hoàn thành mục tiêu!
              </motion.p>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
