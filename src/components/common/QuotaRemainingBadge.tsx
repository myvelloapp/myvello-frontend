"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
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

const MODULE_TITLES: Record<QuotaModuleKey, string> = {
  vehicles: "Vehicles",
  emis: "EMIs & Loans",
  subscriptions: "Subscriptions",
  documents: "Documents",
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
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const info = getQuotaInfo(module);

  const computePos = () => {
    const el = triggerRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const popW = 248;
    const left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.left + rect.width / 2 - popW / 2));
    const estimatedH = 112;
    const showAbove = rect.bottom + estimatedH + 14 > window.innerHeight && rect.top > estimatedH + 20;
    const top = showAbove ? rect.top - estimatedH - 8 : rect.bottom + 8;
    setPos({ top, left });
  };

  useEffect(() => {
    if (!open) return;
    computePos();

    const onDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onScroll = () => setOpen(false);

    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  if (!flags.enforce_plan_limits || !info) return null;

  const isUnlimited = info.isUnlimited;
  const isFull = !isUnlimited && info.remaining === 0;
  const isLast = !isUnlimited && info.remaining === 1;
  const isMonthly = info.quotaMode === "monthly_add";

  const resetShort =
    isMonthly && info.resetsAt
      ? new Date(info.resetsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : null;

  const resetLong =
    isMonthly && info.resetsAt
      ? new Date(info.resetsAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null;

  const badgeLabel = isUnlimited ? (
    <>
      <span>∞</span>
      <span>Unlimited</span>
    </>
  ) : isFull ? (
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

  const pillClasses = cn(
    "tap-target-y inline-flex items-center gap-1 px-2.5 sm:px-2 h-6 sm:h-5 rounded-full border text-[10.5px] sm:text-[10px] font-extrabold leading-none tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer touch-manipulation",
    isUnlimited
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
      : isFull
      ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
      : isLast
      ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
      : THEME_CLASSES[module],
    className
  );

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isFull) {
      setOpen(false);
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
      return;
    }
    setOpen((v) => !v);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleClick}
        aria-expanded={!isFull && open}
        aria-label={`${MODULE_TITLES[module]} quota info`}
        className={pillClasses}
      >
        {badgeLabel}
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            role="tooltip"
            style={{ top: pos.top, left: pos.left, width: 248 }}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-[140] rounded-2xl bg-[#141210] text-white border border-stone-800 shadow-[0_14px_34px_-10px_rgba(20,18,16,0.45)] p-3 text-left space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black text-amber-300 truncate">
                {info.planName}
                {isMonthly ? " · Yearly" : ""}
              </span>
              <span className="text-[10.5px] font-extrabold text-white/90 tabular-nums shrink-0">
                {isUnlimited ? "∞ Unlimited" : `${info.used} / ${info.limit}`}
              </span>
            </div>

            <p className="text-[11px] leading-snug text-stone-200 font-medium">
              {isUnlimited
                ? `Unlimited ${MODULE_TITLES[module].toLowerCase()} included on your plan.`
                : isMonthly
                ? `${info.remaining} new ${MODULE_TITLES[module].toLowerCase()} left this month${
                    resetLong ? ` · Resets ${resetLong} (no rollover)` : ""
                  }.`
                : `${info.remaining} more ${MODULE_TITLES[module].toLowerCase()} available on your plan.`}
            </p>

            <p className="text-[10px] leading-snug text-stone-400 pt-1 border-t border-stone-800">
              {module === "subscriptions"
                ? "Shared items from family members and your MyVello plan never count toward your limit."
                : "Shared items from family members never count toward your limit."}
            </p>

            {!isUnlimited && (
              <Link
                href="/account/billing"
                onClick={() => setOpen(false)}
                className="inline-block text-[10.5px] font-bold text-amber-300 hover:text-amber-200 pt-0.5"
              >
                Manage plan →
              </Link>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
