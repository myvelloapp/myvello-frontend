"use client";

import { useEffect, useState } from "react";
import apiClient from "@/lib/api";
import { ApiResponse } from "@/types";
import { onClearQuickCaches, shouldRefetchOnFocus } from "@/lib/quickSync";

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

const FLAGS_CACHE_TTL_MS = 60_000;
const FLAGS_FOCUS_GAP_MS = 30_000;

let cachedFlags: PublicFeatureFlags | null = null;
let cachedAt = 0;
let inFlightFlags: Promise<PublicFeatureFlags> | null = null;
const subscribers = new Set<(flags: PublicFeatureFlags) => void>();

function notifySubscribers(flags: PublicFeatureFlags): void {
  for (const fn of subscribers) {
    fn(flags);
  }
}

export function invalidateFeatureFlagsCache(): void {
  cachedFlags = null;
  cachedAt = 0;
  inFlightFlags = null;
}

onClearQuickCaches(() => {
  // Flags are mostly public, keep them cached across auth resets except force-stale timestamp
  cachedAt = 0;
});

function loadFlagsShared(force = false): Promise<PublicFeatureFlags> {
  const now = Date.now();
  if (!force && cachedFlags && now - cachedAt < FLAGS_CACHE_TTL_MS) {
    return Promise.resolve(cachedFlags);
  }
  if (inFlightFlags) {
    return inFlightFlags;
  }

  inFlightFlags = apiClient
    .get<ApiResponse<Partial<PublicFeatureFlags>>>("/auth/flags")
    .then((res) => {
      const merged: PublicFeatureFlags = {
        ...DEFAULT_FEATURE_FLAGS,
        ...(res.data?.data || {}),
      };
      cachedFlags = merged;
      cachedAt = Date.now();
      notifySubscribers(merged);
      return merged;
    })
    .catch(() => cachedFlags || DEFAULT_FEATURE_FLAGS)
    .finally(() => {
      inFlightFlags = null;
    });

  return inFlightFlags;
}

export function useFeatureFlags(): PublicFeatureFlags {
  const [flags, setFlags] = useState<PublicFeatureFlags>(cachedFlags || DEFAULT_FEATURE_FLAGS);

  useEffect(() => {
    const listener = (next: PublicFeatureFlags) => setFlags(next);
    subscribers.add(listener);

    void loadFlagsShared(false);

    const handleFocus = () => {
      if (!shouldRefetchOnFocus(cachedAt, FLAGS_FOCUS_GAP_MS)) return;
      void loadFlagsShared(true);
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      subscribers.delete(listener);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  return flags;
}
