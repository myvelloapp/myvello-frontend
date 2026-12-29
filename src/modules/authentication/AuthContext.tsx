"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { User } from "@/types";
import { authService, clearAuthCookie, LoginPayload, RegisterPayload } from "@/services/authService";
import { clearAllQuickCaches, setQuickCacheUser } from "@/lib/quickSync";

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
