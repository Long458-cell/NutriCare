import { create } from "zustand";
import type { Profile, UserMetrics } from "@/types/database";

interface AuthState {
  user: Profile | null;
  metrics: UserMetrics | null;
  isLoading: boolean;
  setUser: (user: Profile | null) => void;
  setMetrics: (metrics: UserMetrics | null) => void;
  setLoading: (loading: boolean) => void;
  reset: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  metrics: null,
  isLoading: true,
  setUser: (user) => set({ user }),
  setMetrics: (metrics) => set({ metrics }),
  setLoading: (isLoading) => set({ isLoading }),
  reset: () => set({ user: null, metrics: null, isLoading: false }),
}));
