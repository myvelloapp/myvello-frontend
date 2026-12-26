"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { billingService } from "@/services/billingService";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
import { openPlanLimitModal } from "@/components/common/UpgradePlanModal";

export type GuardedModule = "vehicles" | "emis" | "subscriptions" | "documents";

/**
 * Proactive upfront quota guard mounted on module `/new` pages.
 * Checks effective plan limits immediately on entry (including expired plans
 * that reverted to Free) so users never waste time filling forms or uploading
 * files before discovering they hit their quota.
 *
 * Automatically skips when:
 *  - Editing an existing record (`?edit=...`)
 *  - Super Admin disabled `enforce_plan_limits`
 */
export function PlanLimitGuard({
  module,
  fallbackHref,
}: {
  module: GuardedModule;
  fallbackHref: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const flags = useFeatureFlags();

  useEffect(() => {
    // Wait until feature flags finish resolving or skip if enforcement is OFF
    if (!flags.enforce_plan_limits) return;

    // Never block editing an existing record
    const editParam = searchParams.get("edit");
    if (editParam && editParam.trim() !== "") return;

    let cancelled = false;

    billingService
      .getStatus()
      .then((status) => {
        if (cancelled || !status) return;
        const isMonthlyAdd = status.current_plan?.quota_mode === "monthly_add";
        const limit = isMonthlyAdd
          ? status.current_plan?.monthly_quotas?.[module]
          : status.current_plan?.limits?.[module];
        const used = isMonthlyAdd
          ? status.monthly_usage?.[module]
          : status.usage?.[module];

        if (typeof limit === "number" && limit >= 0 && typeof used === "number" && used >= limit) {
          const returnTo =
            typeof window !== "undefined"
              ? `${window.location.pathname}${window.location.search}`
              : undefined;

          // UpgradePlanModal lives in RootLayout so it survives router.replace & loading.tsx cleanly
          openPlanLimitModal({
            module,
            quota_mode: isMonthlyAdd ? "monthly_add" : "total",
            used,
            limit,
            resets_at: isMonthlyAdd ? status.current_plan?.cycle_resets_at ?? null : null,
            plan_id: status.current_plan?.id,
            returnTo,
          });

          router.replace(fallbackHref);
        }
      })
      .catch(() => {
        // Fail open on transient network errors — backend still enforces hard limit on save
      });

    return () => {
      cancelled = true;
    };
  }, [flags.enforce_plan_limits, module, fallbackHref, router, searchParams]);

  return null;
}
