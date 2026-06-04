import { create } from "zustand";
import type { DailySummary, FoodLogWithFood } from "@/types";

interface AppState {
  // Daily tracking
  dailySummary: DailySummary | null;
  setDailySummary: (summary: DailySummary) => void;

  // Water tracker
  waterGlasses: number;
  setWaterGlasses: (glasses: number) => void;
  incrementWater: () => void;
  decrementWater: () => void;

  // Sidebar state
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;

  // Food log for today
  todayFoodLogs: FoodLogWithFood[];
  setTodayFoodLogs: (logs: FoodLogWithFood[]) => void;
  addFoodLog: (log: FoodLogWithFood) => void;

  // Loading states
  isDashboardLoading: boolean;
  setDashboardLoading: (loading: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Daily tracking
  dailySummary: null,
  setDailySummary: (summary) => set({ dailySummary: summary }),

  // Water tracker
  waterGlasses: 0,
  setWaterGlasses: (glasses) => set({ waterGlasses: glasses }),
  incrementWater: () => set((state) => ({ waterGlasses: state.waterGlasses + 1 })),
  decrementWater: () =>
    set((state) => ({
      waterGlasses: Math.max(0, state.waterGlasses - 1),
    })),

  // Sidebar state
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  // Food log for today
  todayFoodLogs: [],
  setTodayFoodLogs: (logs) => set({ todayFoodLogs: logs }),
  addFoodLog: (log) =>
    set((state) => ({ todayFoodLogs: [...state.todayFoodLogs, log] })),

  // Loading states
  isDashboardLoading: true,
  setDashboardLoading: (loading) => set({ isDashboardLoading: loading }),
}));
