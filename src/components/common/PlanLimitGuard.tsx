"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { billingService } from "@/services/billingService";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";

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
        const limit = status.current_plan?.limits?.[module];
        const used = status.usage?.[module];

        if (typeof limit === "number" && limit >= 0 && typeof used === "number" && used >= limit) {
          const returnTo =
            typeof window !== "undefined"
              ? `${window.location.pathname}${window.location.search}`
              : undefined;

          router.replace(fallbackHref);

          // Delay slightly so the destination page settles while the modal opens cleanly on top
          window.setTimeout(() => {
            window.dispatchEvent(
              new CustomEvent("myvello:plan_limit_reached", {
                detail: {
                  module,
                  used,
                  limit,
                  plan_id: status.current_plan?.id,
                  returnTo,
                },
              })
            );
          }, 80);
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
