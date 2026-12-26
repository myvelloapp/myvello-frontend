"use client";

import { useEffect, useState } from "react";
import { billingService, BillingStatusData } from "@/services/billingService";
import { useAuth } from "@/modules/authentication/AuthContext";
import { onClearQuickCaches } from "@/lib/quickSync";

export type QuotaModuleKey = "vehicles" | "emis" | "subscriptions" | "documents";

export interface ModuleQuotaInfo {
  isUnlimited: boolean;
  quotaMode: "total" | "monthly_add";
  used: number;
  limit: number;
  remaining: number;
  resetsAt: string | null;
  planId: string;
  planName: string;
}

const CACHE_TTL_MS = 30_000;

let cachedUserKey: string | null = null;
let cachedStatus: BillingStatusData | null = null;
let cachedAt = 0;
let inflight: Promise<BillingStatusData | null> | null = null;
let inflightKey: string | null = null;
const listeners = new Set<(data: BillingStatusData | null) => void>();

function notifyAll(data: BillingStatusData | null) {
  for (const fn of listeners) {
    fn(data);
  }
}

export function resetPlanQuotaCache(): void {
  cachedUserKey = null;
  cachedStatus = null;
  cachedAt = 0;
  inflight = null;
  inflightKey = null;
  notifyAll(null);
}

onClearQuickCaches(() => {
  resetPlanQuotaCache();
});

export function getCachedBillingStatus(userId?: number | null): BillingStatusData | null {
  if (!userId || !cachedUserKey || !cachedStatus) return null;
  return cachedUserKey.startsWith(`${userId}:`) ? cachedStatus : null;
}

export function setCachedBillingStatus(userId: number, planKey: string, data: BillingStatusData): void {
  cachedUserKey = `${userId}:${planKey}`;
  cachedStatus = data;
  cachedAt = Date.now();
  notifyAll(data);
}

async function fetchStatusShared(userKey: string, force = false): Promise<BillingStatusData | null> {
  if (cachedUserKey !== userKey) {
    cachedUserKey = userKey;
    cachedStatus = null;
    cachedAt = 0;
    inflight = null;
    inflightKey = null;
    notifyAll(null);
  }

  if (!force && cachedStatus && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedStatus;
  }
  if (!force && inflight && inflightKey === userKey) {
    return inflight;
  }

  inflightKey = userKey;
  inflight = billingService
    .getStatus()
    .then((data) => {
      if (cachedUserKey === userKey) {
        cachedStatus = data;
        cachedAt = Date.now();
        notifyAll(data);
      }
      return data;
    })
    .catch(() => (cachedUserKey === userKey ? cachedStatus : null))
    .finally(() => {
      if (inflightKey === userKey) {
        inflight = null;
        inflightKey = null;
      }
    });

  return inflight;
}

/**
 * Trigger an immediate refresh of all mounted QuotaRemainingBadge indicators
 * after creating or deleting a vehicle, EMI, subscription, or document.
 */
export function notifyQuotaChanged() {
  if (typeof window === "undefined") return;
  cachedAt = 0;
  window.dispatchEvent(new CustomEvent("myvello:quota_changed"));
}

/**
 * Shared cached billing quota hook (1 API call across Dashboard + all 4 module pages).
 * Automatically scoped per authenticated user + plan so switching accounts or plans never leaks stale limits.
 */
export function usePlanQuota() {
  const { user } = useAuth();
  const planKey = (user as { current_plan_id?: string } | null)?.current_plan_id || "";
  const userKey = user?.id ? `${user.id}:${planKey}` : "";

  const [status, setStatus] = useState<BillingStatusData | null>(() =>
    userKey && cachedUserKey === userKey ? cachedStatus : null
  );

  useEffect(() => {
    if (!userKey) {
      setStatus(null);
      return;
    }

    let active = true;
    const listener = (data: BillingStatusData | null) => {
      if (active) setStatus(data);
    };
    listeners.add(listener);

    void fetchStatusShared(userKey, cachedUserKey !== userKey);

    const handleRefresh = () => {
      void fetchStatusShared(userKey, true);
    };

    window.addEventListener("myvello:quota_changed", handleRefresh);
    return () => {
      active = false;
      listeners.delete(listener);
      window.removeEventListener("myvello:quota_changed", handleRefresh);
    };
  }, [userKey]);

  const getQuotaInfo = (module: QuotaModuleKey): ModuleQuotaInfo | null => {
    if (!status) return null;

    const isMonthlyAdd = status.current_plan?.quota_mode === "monthly_add";
    const limit = isMonthlyAdd
      ? status.current_plan?.monthly_quotas?.[module]
      : status.current_plan?.limits?.[module];
    const used = isMonthlyAdd
      ? status.monthly_usage?.[module]
      : status.usage?.[module];

    if (typeof limit !== "number" || limit < 0) {
      return {
        isUnlimited: true,
        quotaMode: isMonthlyAdd ? "monthly_add" : "total",
        used: typeof used === "number" ? used : 0,
        limit: -1,
        remaining: -1,
        resetsAt: null,
        planId: status.current_plan?.id || "free",
        planName: status.current_plan?.name || "Free Starter",
      };
    }

    const safeUsed = typeof used === "number" ? used : 0;
    return {
      isUnlimited: false,
      quotaMode: isMonthlyAdd ? "monthly_add" : "total",
      used: safeUsed,
      limit,
      remaining: Math.max(0, limit - safeUsed),
      resetsAt: isMonthlyAdd ? status.current_plan?.cycle_resets_at ?? null : null,
      planId: status.current_plan?.id || "free",
      planName: status.current_plan?.name || "Free Starter",
    };
  };

  return { status, getQuotaInfo };
}
