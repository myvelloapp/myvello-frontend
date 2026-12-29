"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { User } from "@/types";
import apiClient from "@/lib/api";
import { authService, clearAuthCookie, LoginPayload, RegisterPayload } from "@/services/authService";
import {
  clearAllQuickCaches,
  emitQuickSync,
  setQuickCacheUser,
  type QuickSyncChannel,
} from "@/lib/quickSync";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  // Keep initial SSR & client hydration identical; hydrate cached session synchronously in useEffect
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const refreshInFlightRef = useRef<Promise<void> | null>(null);
  const lastRefreshAtRef = useRef<number>(0);

  const refreshUser = useCallback(async () => {
    if (refreshInFlightRef.current) {
      return refreshInFlightRef.current;
    }

    const token = typeof window !== "undefined" ? localStorage.getItem("myvello_token") : null;
    if (!token) {
      // Clear stale cookie so middleware never bounces /login <-> /dashboard in a loop
      clearAuthCookie();
      setQuickCacheUser(null);
      setUser(null);
      setIsLoading(false);
      return;
    }

    const run = (async () => {
      const controller = new AbortController();
      const abortTimer = setTimeout(() => controller.abort(), 10000);
      try {
        const currentUser = await authService.getAuthenticatedUser(controller.signal);
        setQuickCacheUser(currentUser?.id ?? null);
        setUser((prev) => {
          if (prev && JSON.stringify(prev) === JSON.stringify(currentUser)) {
            return prev;
          }
          return currentUser;
        });
        if (typeof window !== "undefined" && currentUser) {
          try {
            localStorage.setItem("myvello_user", JSON.stringify(currentUser));
          } catch {}
        }
      } catch {
        // If verification genuinely failed (e.g. 401 token expired)
        if (typeof window !== "undefined" && !localStorage.getItem("myvello_token")) {
          setQuickCacheUser(null);
          clearAllQuickCaches();
          setUser(null);
          try {
            localStorage.removeItem("myvello_user");
          } catch {}
        }
      } finally {
        clearTimeout(abortTimer);
        lastRefreshAtRef.current = Date.now();
        refreshInFlightRef.current = null;
        setIsLoading(false);
      }
    })();

    refreshInFlightRef.current = run;
    return run;
  }, []);

  useEffect(() => {
    try {
      const token = localStorage.getItem("myvello_token");
      const cachedUser = localStorage.getItem("myvello_user");
      if (token && cachedUser) {
        const parsed = JSON.parse(cachedUser) as User;
        setQuickCacheUser(parsed?.id ?? null);
        setUser(parsed);
        setIsLoading(false);
      } else if (!token) {
        setQuickCacheUser(null);
        setIsLoading(false);
      }
    } catch {
      // ignore invalid cache and fall back to refreshUser
    }
    refreshUser();
  }, [refreshUser]);

  // Silently re-sync user preferences when returning to the tab (debounced, zero UI blocking)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleFocusSync = () => {
      if (document.visibilityState !== "visible") return;
      if (!localStorage.getItem("myvello_token")) return;
      if (Date.now() - lastRefreshAtRef.current < 4000) return;
      refreshUser();
    };
    window.addEventListener("focus", handleFocusSync);
    document.addEventListener("visibilitychange", handleFocusSync);
    return () => {
      window.removeEventListener("focus", handleFocusSync);
      document.removeEventListener("visibilitychange", handleFocusSync);
    };
  }, [refreshUser]);

  // Smart cross-device version heartbeat: polls lightweight O(1) `/sync/versions` every 5s
  // ONLY while the tab is visible, and emits targeted QuickSync events only for changed modules.
  const activeUserId = user?.id ?? null;
  useEffect(() => {
    if (typeof window === "undefined" || !activeUserId) return;

    let cancelled = false;
    let inFlight = false;
    let lastPollAt = 0;
    let lastVersions: Record<string, number> | null = null;
    let activeController: AbortController | null = null;

    const pollVersions = async () => {
      if (cancelled || inFlight) return;
      if (document.visibilityState !== "visible") return;
      if (!localStorage.getItem("myvello_token")) return;

      inFlight = true;
      lastPollAt = Date.now();
      const controller = new AbortController();
      activeController = controller;
      const abortTimer = window.setTimeout(() => controller.abort(), 4500);

      try {
        const res = await apiClient.get<{
          success?: boolean;
          data?: Record<string, number>;
        }>("/sync/versions", { signal: controller.signal });

        if (cancelled) return;
        const next = res.data?.data;
        if (!next || typeof next !== "object") return;

        // First response sets baseline without triggering unnecessary refetches.
        if (lastVersions === null) {
          lastVersions = { ...next };
          return;
        }

        const prev = lastVersions;
        lastVersions = { ...next };

        const changed = new Set<QuickSyncChannel>();
        let profileChanged = false;

        const hasBumped = (key: string) =>
          typeof next[key] === "number" && next[key] > (prev[key] ?? 0);

        if (hasBumped("vehicles")) {
          changed.add("vehicles");
        }
        if (hasBumped("emis")) {
          changed.add("emis");
          changed.add("calendar");
          changed.add("payments");
        }
        if (hasBumped("subscriptions")) {
          changed.add("subscriptions");
          changed.add("subscription_calendar");
          changed.add("payments");
        }
        if (hasBumped("documents")) {
          changed.add("documents");
        }
        if (hasBumped("family")) {
          changed.add("family");
          changed.add("workspaces");
        }
        if (hasBumped("profile")) {
          profileChanged = true;
          changed.add("profile");
        }

        if (changed.size > 0) {
          emitQuickSync(Array.from(changed), {
            broadcast: true,
            force: true,
            invalidatePrefixes: ["dashboard:"],
          });
        }
        if (profileChanged) {
          void refreshUser();
        }
      } catch {
        // Silent fail when offline or endpoint not yet deployed — never interrupt UI.
      } finally {
        window.clearTimeout(abortTimer);
        if (activeController === controller) {
          activeController = null;
        }
        inFlight = false;
      }
    };

    // Establish initial baseline shortly after mount
    const initTimer = window.setTimeout(() => {
      void pollVersions();
    }, 800);

    const intervalId = window.setInterval(() => {
      void pollVersions();
    }, 5000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible" && Date.now() - lastPollAt >= 1500) {
        void pollVersions();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
      activeController?.abort();
    };
  }, [activeUserId, refreshUser]);

  const login = useCallback(async (payload: LoginPayload) => {
    const data = await authService.login(payload);
    setQuickCacheUser(data.user?.id ?? null);
    setUser(data.user);
    try {
      sessionStorage.removeItem("myvello_pwa_dismissed_session");
      localStorage.removeItem("myvello_pwa_dismissed");
    } catch {
      // ignore
    }
    if (!data.email_verified) {
      router.push("/verify-email");
    } else {
      // If user came via a copied link with redirect parameter, send them back to that page safely
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const redirectParam = params.get("redirect");
        if (redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")) {
          router.push(redirectParam);
          return;
        }
      }
      router.push("/dashboard");
    }
  }, [router]);

  const register = useCallback(async (payload: RegisterPayload) => {
    const data = await authService.register(payload);
    setQuickCacheUser(data.user?.id ?? null);
    setUser(data.user);
    try {
      sessionStorage.removeItem("myvello_pwa_dismissed_session");
      localStorage.removeItem("myvello_pwa_dismissed");
    } catch {
      // ignore
    }
    router.push("/verify-email");
  }, [router]);

  const logout = useCallback(async () => {
    await authService.logout();
    setQuickCacheUser(null);
    clearAllQuickCaches();
    setUser(null);
    try {
      sessionStorage.removeItem("myvello_pwa_dismissed_session");
      localStorage.removeItem("myvello_pwa_dismissed");
    } catch {
      // ignore
    }
    router.push("/login");
  }, [router]);

  const contextValue = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isEmailVerified: Boolean(user?.email_verified_at),
      isLoading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, register, logout, refreshUser]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
