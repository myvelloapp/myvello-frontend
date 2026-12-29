"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ArrowRight, X } from "@/components/icons/SolarIcons";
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
    bodyText: string;
    closeBtn: string;
    usageBoxBg: string;
    usageBoxBorder: string;
    usageLabel: string;
    usagePillBorder: string;
    usageSub: string;
    btnClass: string;
    btnStyle?: React.CSSProperties;
    footerBorder: string;
    laterHover: string;
    shieldIcon: string;
  }
> = {
  maroon: {
    backdrop: "bg-[#4A0D1D]/45",
    sheetBg: "bg-[#FDF5F7]",
    sheetBorder: "border-[#F5D5DC]/90",
    handleBg: "bg-[#4A0D1D]/15",
    heading: "text-[#4A0D1D]",
    bodyText: "text-[#7A4654]",
    closeBtn:
      "text-[#4A0D1D] hover:text-[#881337] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.14)]",
    usageBoxBg: "linear-gradient(135deg, #6B0F2B 0%, #4A0D1D 60%, #2D0611 100%)",
    usageBoxBorder: "border-[#881337]",
    usageLabel: "text-[#FDA4AF]",
    usagePillBorder: "border-[#BE123C]",
    usageSub: "text-[#F5D5DC]",
    btnClass: "btn-gradient-maroon",
    footerBorder: "border-[#F5D5DC]/80",
    laterHover: "hover:bg-[#FCEEF1] hover:text-[#4A0D1D]",
    shieldIcon: "text-[#881337]",
  },
  emerald: {
    backdrop: "bg-[#02361B]/45",
    sheetBg: "bg-[#EDF8F2]",
    sheetBorder: "border-emerald-100/90",
    handleBg: "bg-emerald-950/15",
    heading: "text-[#02361B]",
    bodyText: "text-emerald-900/75",
    closeBtn:
      "text-[#02361B] hover:text-emerald-700 shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]",
    usageBoxBg: "linear-gradient(135deg, #064E3B 0%, #02361B 62%, #011F10 100%)",
    usageBoxBorder: "border-[#047857]",
    usageLabel: "text-emerald-300",
    usagePillBorder: "border-[#10B981]",
    usageSub: "text-emerald-100/80",
    btnClass: "btn-gradient-glow",
    footerBorder: "border-emerald-100/80",
    laterHover: "hover:bg-[#E7F8EE] hover:text-[#02361B]",
    shieldIcon: "text-emerald-600",
  },
  violet: {
    backdrop: "bg-[#1E1042]/45",
    sheetBg: "bg-[#F4EFFD]",
    sheetBorder: "border-violet-200/80",
    handleBg: "bg-violet-950/15",
    heading: "text-[#1E1042]",
    bodyText: "text-violet-950/75",
    closeBtn:
      "text-[#1E1042] hover:text-violet-700 shadow-[0_4px_14px_-4px_rgba(30,16,66,0.14)]",
    usageBoxBg: "linear-gradient(135deg, #4C1D95 0%, #2E1065 62%, #1E1042 100%)",
    usageBoxBorder: "border-[#6D28D9]",
    usageLabel: "text-violet-300",
    usagePillBorder: "border-[#7C3AED]",
    usageSub: "text-violet-100/80",
    btnClass: "btn-gradient-violet",
    footerBorder: "border-violet-200/70",
    laterHover: "hover:bg-[#EFE7FE] hover:text-[#1E1042]",
    shieldIcon: "text-[#5B21B6]",
  },
  orange: {
    backdrop: "bg-[#451A03]/45",
    sheetBg: "bg-[#FFF8F1]",
    sheetBorder: "border-[#FED7AA]/90",
    handleBg: "bg-amber-950/15",
    heading: "text-[#451A03]",
    bodyText: "text-amber-950/75",
    closeBtn:
      "text-[#451A03] hover:text-orange-700 shadow-[0_4px_14px_-4px_rgba(69,26,3,0.14)]",
    usageBoxBg: "linear-gradient(135deg, #7C2D12 0%, #451A03 62%, #290E02 100%)",
    usageBoxBorder: "border-[#C2410C]",
    usageLabel: "text-[#FDBA74]",
    usagePillBorder: "border-[#EA580C]",
    usageSub: "text-[#FFEDD5]/85",
    btnClass: "shadow-[0_8px_20px_-6px_rgba(194,65,12,0.42)] hover:opacity-95",
    btnStyle: {
      backgroundImage: "linear-gradient(102deg, #EA580C 0%, #C2410C 52%, #9A3412 100%)",
    },
    footerBorder: "border-[#FED7AA]/80",
    laterHover: "hover:bg-[#FFF3EB] hover:text-[#451A03]",
    shieldIcon: "text-[#C2410C]",
  },
  obsidian: {
    backdrop: "bg-[#141210]/50",
    sheetBg: "bg-[#F8F5EE]",
    sheetBorder: "border-[#EAE2D3]",
    handleBg: "bg-stone-900/15",
    heading: "text-[#141210]",
    bodyText: "text-[#57534E]",
    closeBtn:
      "text-[#141210] hover:text-amber-700 shadow-[0_4px_14px_-4px_rgba(20,18,16,0.14)]",
    usageBoxBg: "linear-gradient(135deg, #2B1D0E 0%, #141210 62%, #0D0B09 100%)",
    usageBoxBorder: "border-[#5C3A16]",
    usageLabel: "text-[#FBBF24]",
    usagePillBorder: "border-[#D97706]",
    usageSub: "text-[#D6CEC2]",
    btnClass: "btn-gradient-obsidian",
    footerBorder: "border-[#EAE2D3]",
    laterHover: "hover:bg-stone-200/60 hover:text-[#141210]",
    shieldIcon: "text-emerald-600",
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
        <div className="px-4 sm:px-6 pt-3.5 sm:pt-6 pb-3 shrink-0">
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
              <p className={cn("mt-1.5 text-[13px] sm:text-[13.5px] leading-relaxed font-medium", t.bodyText)}>
                {isMonthlyAdd ? (
                  <>
                    You&apos;ve added all{" "}
                    <strong className={cn("font-extrabold", t.heading)}>
                      {detail.limit} new {meta.noun}
                    </strong>{" "}
                    included this month on{" "}
                    <strong className={cn("font-extrabold", t.heading)}>
                      MyVello Pro (Yearly)
                    </strong>
                    . Unused slots do not roll over.
                  </>
                ) : detail.plan_id === "pro" ? (
                  <>
                    You&apos;ve used all available{" "}
                    <strong className={cn("font-extrabold", t.heading)}>{meta.noun}</strong> on{" "}
                    <strong className={cn("font-extrabold", t.heading)}>MyVello Pro</strong>. Switch
                    to Yearly for fresh monthly slots or go{" "}
                    <strong className={cn("font-extrabold", t.heading)}>Ultra</strong> for
                    Unlimited!
                  </>
                ) : (
                  <>
                    You&apos;ve used all available{" "}
                    <strong className={cn("font-extrabold", t.heading)}>{meta.noun}</strong> on your
                    current plan. Upgrade to unlock higher limits across all modules.
                  </>
                )}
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

        {/* Middle Body: Iconic Dark Module-Themed Current Plan Usage Box */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-5 pt-1">
          {typeof detail.used === "number" && typeof detail.limit === "number" && (
            <div
              className={cn("rounded-[20px] border p-5 text-center shadow-sm", t.usageBoxBorder)}
              style={{ backgroundImage: t.usageBoxBg }}
            >
              <p className={cn("text-[10px] font-bold uppercase tracking-[2px] mb-2.5", t.usageLabel)}>
                {isMonthlyAdd ? "This Month's Add Quota" : "Current Plan Usage"}
              </p>
              <div
                suppressHydrationWarning
                className={cn(
                  "inline-block bg-white border-2 rounded-xl px-6 py-2 text-2xl font-black tabular-nums tracking-wide",
                  t.usagePillBorder,
                  t.heading
                )}
              >
                {detail.used} / {detail.limit}
              </div>
              <p className={cn("text-[11px] font-medium mt-2.5", t.usageSub)}>
                {isMonthlyAdd && resetDateFormatted
                  ? `Next +${detail.limit} slots unlock on ${resetDateFormatted} · Or go Ultra`
                  : "Upgrade anytime • Instant activation"}
              </p>
            </div>
          )}

          <p className="mt-3.5 flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-slate-400">
            <ShieldCheck className={cn("w-3.5 h-3.5 shrink-0 stroke-[2]", t.shieldIcon)} />
            <span>Your existing {meta.noun} remain safe &amp; accessible.</span>
          </p>
        </div>

        {/* Sticky Bottom Action Bar Matching MarkAsPaidModal + Next Step Button Gradient */}
        <div
          className={cn(
            "px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/90 backdrop-blur-md border-t shrink-0 space-y-1.5",
            t.footerBorder
          )}
        >
          <Link
            href={upgradeHref}
            onClick={() => setDetail(null)}
            style={t.btnStyle}
            className={cn(
              "w-full h-12 min-h-[48px] rounded-2xl text-white text-sm font-extrabold transition-all cursor-pointer active:scale-[0.99] flex items-center justify-center gap-2 touch-manipulation",
              t.btnClass
            )}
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
