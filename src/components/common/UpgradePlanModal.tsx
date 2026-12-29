"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Crown,
  ShieldCheck,
  Sparkles,
  X,
} from "@/components/icons/SolarIcons";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

export interface PlanLimitDetail {
  message?: string;
  module?: string;
  quota_mode?: "total" | "monthly_add";
  used?: number;
  limit?: number;
  resets_at?: string | null;
  plan_id?: string;
  returnTo?: string;
}

/**
 * Trigger the persistent global UpgradePlanModal (mounted in RootLayout so it
 * survives route transitions, redirects, and loading.tsx skeletons seamlessly).
 */
export function openPlanLimitModal(detail: PlanLimitDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("myvello:plan_limit_reached", { detail }));
}

const MODULE_LABELS: Record<string, { title: string; noun: string }> = {
  emis: { title: "EMI Limit Reached", noun: "EMIs" },
  vehicles: { title: "Garage Limit Reached", noun: "vehicles" },
  subscriptions: { title: "Subscription Limit Reached", noun: "subscriptions" },
  documents: { title: "Document Vault Limit Reached", noun: "documents" },
  family_members: { title: "Family Limit Reached", noun: "family members" },
};

type ThemeKey = "emerald" | "violet" | "orange" | "maroon" | "obsidian";

const MODAL_THEMES: Record<
  ThemeKey,
  {
    backdrop: string;
    sheetBg: string;
    sheetBorder: string;
    handleBg: string;
    heading: string;
    accentText: string;
    closeBtn: string;
    cardBorder: string;
    cardShadow: string;
    divider: string;
    iconBox: string;
    miniIconBox: string;
    btnGradient: string;
    btnShadow: string;
    footerBorder: string;
    laterHover: string;
  }
> = {
  maroon: {
    backdrop: "bg-[#4A0D1D]/45",
    sheetBg: "bg-[#FDF5F7]",
    sheetBorder: "border-[#F5D5DC]/90",
    handleBg: "bg-[#4A0D1D]/15",
    heading: "text-[#4A0D1D]",
    accentText: "text-[#881337]",
    closeBtn:
      "text-[#4A0D1D] hover:text-[#881337] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.14)]",
    cardBorder: "border-[#F5D5DC]/85",
    cardShadow: "shadow-[0_4px_20px_-6px_rgba(74,13,29,0.07)]",
    divider: "divide-[#F7E5E9]",
    iconBox: "bg-[#FCEEF1] border-[#F5D5DC] text-[#881337]",
    miniIconBox: "bg-[#FCEEF1] border-[#F5D5DC]/80 text-[#881337]",
    btnGradient: "linear-gradient(102deg, #9F1239 0%, #881337 52%, #6B0F2B 100%)",
    btnShadow: "shadow-[0_8px_20px_-6px_rgba(136,19,55,0.42)]",
    footerBorder: "border-[#F5D5DC]/80",
    laterHover: "hover:bg-[#FCEEF1] hover:text-[#4A0D1D]",
  },
  emerald: {
    backdrop: "bg-[#02361B]/45",
    sheetBg: "bg-[#EDF8F2]",
    sheetBorder: "border-emerald-100/90",
    handleBg: "bg-emerald-950/15",
    heading: "text-[#02361B]",
    accentText: "text-[#0E6A39]",
    closeBtn:
      "text-[#02361B] hover:text-emerald-700 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]",
    cardBorder: "border-emerald-100/85",
    cardShadow: "shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]",
    divider: "divide-emerald-100/80",
    iconBox: "bg-[#E7F8EE] border-[#BDEBD0] text-[#047857]",
    miniIconBox: "bg-emerald-50 border-emerald-200/70 text-emerald-700",
    btnGradient: "linear-gradient(102deg, #059669 0%, #047857 52%, #02361B 100%)",
    btnShadow: "shadow-[0_8px_20px_-6px_rgba(2,54,27,0.35)]",
    footerBorder: "border-emerald-100/80",
    laterHover: "hover:bg-[#E7F8EE] hover:text-[#02361B]",
  },
  violet: {
    backdrop: "bg-[#1E1042]/45",
    sheetBg: "bg-[#F4EFFD]",
    sheetBorder: "border-violet-200/80",
    handleBg: "bg-violet-950/15",
    heading: "text-[#1E1042]",
    accentText: "text-[#5B21B6]",
    closeBtn:
      "text-[#1E1042] hover:text-violet-700 shadow-[0_4px_14px_-4px_rgba(30,16,66,0.14)]",
    cardBorder: "border-violet-200/75",
    cardShadow: "shadow-[0_4px_20px_-6px_rgba(46,16,101,0.07)]",
    divider: "divide-violet-100",
    iconBox: "bg-[#EFE7FE] border-[#DBC9FA] text-[#5B21B6]",
    miniIconBox: "bg-violet-50 border-violet-200/80 text-violet-700",
    btnGradient: "linear-gradient(102deg, #6D28D9 0%, #5B21B6 52%, #4C1D95 100%)",
    btnShadow: "shadow-[0_8px_20px_-6px_rgba(91,33,182,0.40)]",
    footerBorder: "border-violet-200/70",
    laterHover: "hover:bg-[#EFE7FE] hover:text-[#1E1042]",
  },
  orange: {
    backdrop: "bg-[#451A03]/45",
    sheetBg: "bg-[#FFF8F1]",
    sheetBorder: "border-[#FED7AA]/90",
    handleBg: "bg-amber-950/15",
    heading: "text-[#451A03]",
    accentText: "text-[#C2410C]",
    closeBtn:
      "text-[#451A03] hover:text-orange-700 shadow-[0_4px_14px_-4px_rgba(69,26,3,0.14)]",
    cardBorder: "border-[#FED7AA]/85",
    cardShadow: "shadow-[0_4px_20px_-6px_rgba(120,53,15,0.07)]",
    divider: "divide-orange-100",
    iconBox: "bg-[#FFF3EB] border-[#FED7AA] text-[#C2410C]",
    miniIconBox: "bg-orange-50 border-orange-200/80 text-orange-700",
    btnGradient: "linear-gradient(102deg, #EA580C 0%, #C2410C 52%, #9A3412 100%)",
    btnShadow: "shadow-[0_8px_20px_-6px_rgba(194,65,12,0.40)]",
    footerBorder: "border-[#FED7AA]/80",
    laterHover: "hover:bg-[#FFF3EB] hover:text-[#451A03]",
  },
  obsidian: {
    backdrop: "bg-[#141210]/50",
    sheetBg: "bg-[#F8F5EE]",
    sheetBorder: "border-[#EAE2D3]",
    handleBg: "bg-stone-900/15",
    heading: "text-[#141210]",
    accentText: "text-[#B45309]",
    closeBtn:
      "text-[#141210] hover:text-amber-700 shadow-[0_4px_14px_-4px_rgba(20,18,16,0.14)]",
    cardBorder: "border-[#EAE2D3]",
    cardShadow: "shadow-[0_4px_20px_-6px_rgba(20,18,16,0.07)]",
    divider: "divide-[#EFE8DA]",
    iconBox: "bg-amber-50 border-amber-200 text-[#B45309]",
    miniIconBox: "bg-amber-50 border-amber-200/80 text-amber-700",
    btnGradient: "linear-gradient(102deg, #D97706 0%, #B45309 52%, #92400E 100%)",
    btnShadow: "shadow-[0_8px_20px_-6px_rgba(180,83,9,0.42)]",
    footerBorder: "border-[#EAE2D3]",
    laterHover: "hover:bg-stone-200/60 hover:text-[#141210]",
  },
};

export function UpgradePlanModal() {
  const [detail, setDetail] = useState<PlanLimitDetail | null>(null);
  const [mounted, setMounted] = useState(false);
  const { isVehicleTheme, isSubscriptionTheme, isDocumentTheme, isDashboardTheme } = useWorkspace();

  useEffect(() => {
    setMounted(true);
    const handleLimit = (e: Event) => {
      const custom = e as CustomEvent<PlanLimitDetail>;
      setDetail(custom.detail || { message: "You've reached your current plan limit." });
    };
    window.addEventListener("myvello:plan_limit_reached", handleLimit);
    return () => window.removeEventListener("myvello:plan_limit_reached", handleLimit);
  }, []);

  if (!detail || !mounted) return null;

  const meta = MODULE_LABELS[detail.module || ""] || {
    title: "Plan Limit Reached",
    noun: "items",
  };

  // Prioritize the triggering module's theme, falling back to the active workspace theme
  const themeKey: ThemeKey =
    detail.module === "vehicles"
      ? "maroon"
      : detail.module === "emis"
      ? "emerald"
      : detail.module === "subscriptions"
      ? "violet"
      : detail.module === "documents"
      ? "orange"
      : isVehicleTheme
      ? "maroon"
      : isSubscriptionTheme
      ? "violet"
      : isDocumentTheme
      ? "orange"
      : isDashboardTheme
      ? "obsidian"
      : "emerald";

  const t = MODAL_THEMES[themeKey];
  const isMonthlyAdd = detail.quota_mode === "monthly_add";
  const planDisplayName = isMonthlyAdd
    ? "MyVello Pro (Yearly)"
    : detail.plan_id === "pro"
    ? "MyVello Pro"
    : detail.plan_id === "ultra"
    ? "MyVello Ultra"
    : "Free Starter";

  const resetDateFormatted =
    isMonthlyAdd && detail.resets_at
      ? new Date(detail.resets_at).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null;

  const upgradeHref =
    detail.returnTo && detail.returnTo.startsWith("/") && !detail.returnTo.startsWith("//")
      ? `/account/billing?returnTo=${encodeURIComponent(detail.returnTo)}`
      : "/account/billing";

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs transition-opacity animate-popup-backdrop select-none",
        t.backdrop
      )}
      onClick={(e) => {
        if (e.target === e.currentTarget) setDetail(null);
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-limit-title"
    >
      <div
        className={cn(
          "relative w-full max-w-lg rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh] animate-sheet-up",
          t.sheetBg,
          t.sheetBorder
        )}
      >
        {/* Standard Header Matching MarkAsPaidModal (no top accent strip line) */}
        <div className="px-4 sm:px-6 pt-3.5 sm:pt-6 pb-3.5 shrink-0">
          <div className={cn("w-10 h-1 rounded-full mx-auto mb-5 sm:hidden", t.handleBg)} />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="plan-limit-title"
                className={cn(
                  "text-[21px] sm:text-[23px] font-black tracking-tight leading-tight",
                  t.heading
                )}
              >
                {isMonthlyAdd ? `Monthly ${meta.title}` : meta.title}
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                Quota reached on{" "}
                <span className={cn("font-bold", t.accentText)}>{planDisplayName}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setDetail(null)}
              aria-label="Close modal"
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0",
                t.closeBtn
              )}
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* Scrollable Body with Grouped Elevated White Cards */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-5 space-y-4">
          {/* Card 1: Plan & Quota Summary Pill Card */}
          <div
            className={cn(
              "bg-white rounded-[20px] border p-3.5 flex items-center justify-between gap-3",
              t.cardBorder,
              t.cardShadow
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={cn(
                  "w-11 h-11 rounded-[12px] border flex items-center justify-center shrink-0",
                  t.iconBox
                )}
              >
                <Crown className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className={cn("font-black text-xs sm:text-[13.5px] truncate", t.heading)}>
                  {planDisplayName}
                </div>
                <div className="text-[11px] font-medium text-slate-400 mt-0.5 truncate">
                  {isMonthlyAdd ? "This Month's Add Quota" : "Current Plan Usage"}
                </div>
              </div>
            </div>

            {typeof detail.used === "number" && typeof detail.limit === "number" && (
              <div className="text-right shrink-0">
                <span
                  suppressHydrationWarning
                  className={cn(
                    "text-base sm:text-lg font-black tracking-tight tabular-nums block leading-none",
                    t.heading
                  )}
                >
                  {detail.used} / {detail.limit}
                </span>
                <span className={cn("text-[10px] font-bold block mt-1", t.accentText)}>
                  {isMonthlyAdd ? "0 Left This Month" : "Limit Reached"}
                </span>
              </div>
            )}
          </div>

          {/* Card 2: Plan Details Grouped Card */}
          <div className="space-y-2">
            <h4 className={cn("text-[13.5px] font-black px-0.5", t.heading)}>
              Plan Details
            </h4>

            <div
              className={cn(
                "bg-white rounded-[20px] border overflow-hidden divide-y",
                t.cardBorder,
                t.cardShadow,
                t.divider
              )}
            >
              {/* Row 1: Explanation */}
              <div className="px-3.5 py-3.5 flex items-start gap-3">
                <div
                  className={cn(
                    "w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5",
                    t.miniIconBox
                  )}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <p className="text-[12.5px] sm:text-[13px] font-medium text-slate-600 leading-relaxed">
                  {isMonthlyAdd ? (
                    <>
                      You&apos;ve added all{" "}
                      <span className={cn("font-bold", t.heading)}>
                        {detail.limit} new {meta.noun}
                      </span>{" "}
                      included this month on{" "}
                      <span className={cn("font-bold", t.heading)}>MyVello Pro (Yearly)</span>.
                      Unused slots do not roll over.
                    </>
                  ) : detail.plan_id === "pro" ? (
                    <>
                      You&apos;ve used all available{" "}
                      <span className={cn("font-bold", t.heading)}>{meta.noun}</span> on{" "}
                      <span className={cn("font-bold", t.heading)}>MyVello Pro</span>. Switch to
                      Yearly for fresh monthly slots or go{" "}
                      <span className={cn("font-bold", t.heading)}>Ultra</span> for Unlimited!
                    </>
                  ) : (
                    <>
                      You&apos;ve used all available{" "}
                      <span className={cn("font-bold", t.heading)}>{meta.noun}</span> on your
                      current plan. Upgrade to unlock higher limits across all modules.
                    </>
                  )}
                </p>
              </div>

              {/* Row 2: Next Reset / Instant Activation */}
              <div className="px-3.5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "w-7 h-7 rounded-lg border flex items-center justify-center shrink-0",
                      t.miniIconBox
                    )}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[12.5px] sm:text-[13px] font-medium text-slate-500 truncate">
                    {isMonthlyAdd ? "Next Quota Reset" : "Activation"}
                  </span>
                </div>
                <span className={cn("text-[12.5px] sm:text-[13px] font-extrabold shrink-0", t.heading)}>
                  {isMonthlyAdd && resetDateFormatted
                    ? `${resetDateFormatted} (+${detail.limit})`
                    : "Instant Upgrade"}
                </span>
              </div>

              {/* Row 3: Data Safety */}
              <div className="px-3.5 py-3 flex items-center gap-3">
                <div
                  className={cn(
                    "w-7 h-7 rounded-lg border flex items-center justify-center shrink-0",
                    t.miniIconBox
                  )}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
                <span className="text-[12px] sm:text-[12.5px] font-medium text-slate-500">
                  Your existing {meta.noun} remain safe &amp; accessible.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Action Bar Matching MarkAsPaidModal */}
        <div
          className={cn(
            "px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/90 backdrop-blur-md border-t shrink-0 space-y-1.5",
            t.footerBorder
          )}
        >
          <Link
            href={upgradeHref}
            onClick={() => setDetail(null)}
            className={cn(
              "w-full h-12 min-h-[48px] rounded-2xl text-white text-sm font-extrabold transition-all cursor-pointer active:scale-[0.99] flex items-center justify-center gap-2 touch-manipulation hover:opacity-95",
              t.btnShadow
            )}
            style={{ backgroundImage: t.btnGradient }}
          >
            <span>Upgrade Plan</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </Link>

          <button
            type="button"
            onClick={() => setDetail(null)}
            className={cn(
              "w-full h-9 rounded-xl text-xs font-bold text-slate-500 cursor-pointer transition-colors touch-manipulation",
              t.laterHover
            )}
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
