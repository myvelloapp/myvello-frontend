"use client";

import { useEffect, useState } from "react";
import apiClient from "@/lib/api";
import { ApiResponse } from "@/types";

export interface PublicFeatureFlags {
  whatsapp_auth_enabled: boolean;
  google_auth_enabled: boolean;
  vehicle_lookup_enabled: boolean;
  email_reminders_enabled: boolean;
  enforce_plan_limits: boolean;
  maintenance_mode: boolean;
}

export const DEFAULT_FEATURE_FLAGS: PublicFeatureFlags = {
  whatsapp_auth_enabled: true,
  google_auth_enabled: true,
  vehicle_lookup_enabled: true,
  email_reminders_enabled: true,
  enforce_plan_limits: true,
  maintenance_mode: false,
};

let cachedFlags: PublicFeatureFlags | null = null;
let cachedAt = 0;

export function invalidateFeatureFlagsCache(): void {
  cachedFlags = null;
  cachedAt = 0;
}

export function useFeatureFlags(): PublicFeatureFlags {
  const [flags, setFlags] = useState<PublicFeatureFlags>(cachedFlags || DEFAULT_FEATURE_FLAGS);

  useEffect(() => {
    let cancelled = false;

    const loadFlags = (force = false) => {
      const now = Date.now();
      if (!force && cachedFlags && now - cachedAt < 10_000) {
        return;
      }

      apiClient
        .get<ApiResponse<Partial<PublicFeatureFlags>>>("/auth/flags")
        .then((res) => {
          if (cancelled) return;
          const merged: PublicFeatureFlags = {
            ...DEFAULT_FEATURE_FLAGS,
            ...(res.data?.data || {}),
          };
          cachedFlags = merged;
          cachedAt = Date.now();
          setFlags(merged);
        })
        .catch(() => {
          // Keep safe defaults if network fails
        });
    };

    loadFlags(false);

    const handleFocus = () => loadFlags(true);
    window.addEventListener("focus", handleFocus);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  return flags;
}
