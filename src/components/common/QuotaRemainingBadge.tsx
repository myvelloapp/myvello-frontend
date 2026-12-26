"use client";

import React from "react";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
import { QuotaModuleKey, usePlanQuota } from "@/hooks/usePlanQuota";
import { openPlanLimitModal } from "@/components/common/UpgradePlanModal";
import { cn } from "@/lib/utils";

const THEME_CLASSES: Record<QuotaModuleKey, string> = {
  vehicles: "bg-[#FCEEF1] text-[#881337] border-[#F5D5DC]",
  emis: "bg-[#E9F9EF] text-[#047857] border-[#B7E4C7]",
  subscriptions: "bg-[#EFE7FE] text-[#5B21B6] border-[#DBC9FA]",
  documents: "bg-[#FFF3EB] text-[#C2410C] border-[#FED7AA]",
};

export function QuotaRemainingBadge({
  module,
  compact = false,
  className,
}: {
  module: QuotaModuleKey;
  compact?: boolean;
  className?: string;
}) {
  const flags = useFeatureFlags();
  const { getQuotaInfo } = usePlanQuota();

  if (!flags.enforce_plan_limits) return null;

  const info = getQuotaInfo(module);
  if (!info) return null;

  if (info.isUnlimited) {
    return (
      <span
        title={`Unlimited ${module} on ${info.planName} · Shared items never count`}
        className={cn(
          "inline-flex items-center gap-1 px-2 h-5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold leading-none whitespace-nowrap shrink-0",
          className
        )}
      >
        <span>∞</span>
        <span>Unlimited</span>
      </span>
    );
  }

  const isFull = info.remaining === 0;
  const isLast = info.remaining === 1;
  const isMonthly = info.quotaMode === "monthly_add";

  const resetShort =
    isMonthly && info.resetsAt
      ? new Date(info.resetsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : null;

  const label = isFull ? (
    isMonthly && resetShort ? (
      <>
        <span className="sm:hidden">0 left</span>
        <span className="hidden sm:inline">{compact ? "0 left" : `0 left · ${resetShort}`}</span>
      </>
    ) : (
      <>
        <span className="sm:hidden">Full</span>
        <span className="hidden sm:inline">{compact ? "Full" : "Limit reached"}</span>
      </>
    )
  ) : isMonthly && !compact ? (
    <>
      <span className="sm:hidden">{info.remaining} left</span>
      <span className="hidden sm:inline">{info.remaining} left this mo</span>
    </>
  ) : (
    `${info.remaining} left`
  );

  const tooltip = isMonthly
    ? `${info.used}/${info.limit} of yours added this month on ${info.planName}${
        resetShort ? ` · Resets ${resetShort} (no rollover)` : ""
      } · Shared items don't count`
    : `${info.used}/${info.limit} of yours used on ${info.planName} · Shared items don't count`;

  const pillClasses = cn(
    "inline-flex items-center px-2 h-5 rounded-full border text-[10px] font-extrabold leading-none tabular-nums whitespace-nowrap shrink-0 transition-colors",
    isFull
      ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 cursor-pointer"
      : isLast
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : THEME_CLASSES[module],
    className
  );

  if (isFull) {
    return (
      <button
        type="button"
        title={tooltip}
        onClick={(e) => {
          e.stopPropagation();
          openPlanLimitModal({
            module,
            quota_mode: info.quotaMode,
            used: info.used,
            limit: info.limit,
            resets_at: info.resetsAt,
            plan_id: info.planId,
            returnTo:
              typeof window !== "undefined"
                ? `${window.location.pathname}${window.location.search}`
                : undefined,
          });
        }}
        className={pillClasses}
      >
        {label}
      </button>
    );
  }

  return (
    <span title={tooltip} className={pillClasses}>
      {label}
    </span>
  );
}
