"use client";

import { useEffect, useState, createContext, useContext, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import type { Profile, UserMetrics } from "@/types/database";
import { Loader2, Leaf } from "lucide-react";

interface AuthContextType {
  isAuthenticated: boolean;
  isAdmin: boolean;
  profile: Profile | null;
  metrics: UserMetrics | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  isAdmin: false,
  profile: null,
  metrics: null,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const { user, metrics, isLoading, setUser, setMetrics, setLoading, reset } =
    useAuthStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function loadSession() {
      setLoading(true);

      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!authUser) {
        reset();
        setReady(true);
        return;
      }

      // Load profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authUser.id)
        .single();

      if (profile) {
        setUser(profile);

        // Load metrics
        const { data: userMetrics } = await supabase
          .from("user_metrics")
          .select("*")
          .eq("user_id", authUser.id)
          .single();

        if (userMetrics) {
          setMetrics(userMetrics);
        }

        // Redirect to onboarding if not completed
        if (
          (!userMetrics || !userMetrics.onboarding_completed) &&
          pathname !== "/onboarding"
        ) {
          router.push("/onboarding");
        }
      }

      setLoading(false);
      setReady(true);
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        reset();
      }
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    reset();
    router.push("/login");
    router.refresh();
  }

  if (!ready || isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 gradient-hero">
        <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center animate-pulse">
          <Leaf className="w-8 h-8 text-white" />
        </div>
        <Loader2 className="w-6 h-6 animate-spin text-fresh-500" />
        <p className="text-muted-foreground text-sm">Đang tải NutriCare...</p>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!user,
        isAdmin: user?.role === "admin",
        profile: user,
        metrics,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
