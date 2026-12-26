"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Crown, ShieldCheck, X } from "@/components/icons/SolarIcons";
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
    border: string;
    topBar: string;
    iconBox: string;
    heading: string;
    body: string;
    usageBoxBg: string;
    usageBoxBorder: string;
    usageLabel: string;
    usagePillBorder: string;
    usageSub: string;
    btnGradient: string;
    btnShadow: string;
    closeHover: string;
    shieldIcon: string;
  }
> = {
  maroon: {
    border: "border-[#F5D5DC]",
    topBar: "linear-gradient(90deg, #BE123C 0%, #881337 52%, #4A0D1D 100%)",
    iconBox: "bg-[#FCEEF1] border-[#F5D5DC] text-[#881337]",
    heading: "text-[#4A0D1D]",
    body: "text-[#7A4654]",
    usageBoxBg: "linear-gradient(135deg, #6B0F2B 0%, #4A0D1D 60%, #2D0611 100%)",
    usageBoxBorder: "border-[#881337]",
    usageLabel: "text-[#FDA4AF]",
    usagePillBorder: "border-[#BE123C]",
    usageSub: "text-[#F5D5DC]",
    btnGradient: "linear-gradient(102deg, #9F1239 0%, #881337 52%, #6B0F2B 100%)",
    btnShadow: "shadow-[0_6px_16px_-4px_rgba(136,19,55,0.42)]",
    closeHover: "hover:bg-[#FCEEF1] hover:text-[#4A0D1D]",
    shieldIcon: "text-[#881337]",
  },
  emerald: {
    border: "border-emerald-200/80",
    topBar: "linear-gradient(90deg, #10B981 0%, #047857 52%, #02361B 100%)",
    iconBox: "bg-[#E9F9EF] border-[#9ADBB8] text-[#047857]",
    heading: "text-[#02361B]",
    body: "text-emerald-900/70",
    usageBoxBg: "linear-gradient(135deg, #064E3B 0%, #02361B 62%, #011F10 100%)",
    usageBoxBorder: "border-[#047857]",
    usageLabel: "text-emerald-300",
    usagePillBorder: "border-[#10B981]",
    usageSub: "text-emerald-100/80",
    btnGradient: "linear-gradient(102deg, #059669 0%, #047857 52%, #02361B 100%)",
    btnShadow: "shadow-[0_6px_16px_-4px_rgba(2,54,27,0.38)]",
    closeHover: "hover:bg-[#E9F9EF] hover:text-[#02361B]",
    shieldIcon: "text-emerald-600",
  },
  violet: {
    border: "border-violet-200/90",
    topBar: "linear-gradient(90deg, #7C3AED 0%, #5B21B6 52%, #1E1042 100%)",
    iconBox: "bg-[#EFE7FE] border-[#DBC9FA] text-[#5B21B6]",
    heading: "text-[#1E1042]",
    body: "text-violet-950/70",
    usageBoxBg: "linear-gradient(135deg, #4C1D95 0%, #2E1065 62%, #1E1042 100%)",
    usageBoxBorder: "border-[#6D28D9]",
    usageLabel: "text-violet-300",
    usagePillBorder: "border-[#7C3AED]",
    usageSub: "text-violet-100/80",
    btnGradient: "linear-gradient(102deg, #6D28D9 0%, #5B21B6 52%, #4C1D95 100%)",
    btnShadow: "shadow-[0_6px_16px_-4px_rgba(91,33,182,0.40)]",
    closeHover: "hover:bg-[#EFE7FE] hover:text-[#1E1042]",
    shieldIcon: "text-[#5B21B6]",
  },
  orange: {
    border: "border-[#FED7AA]",
    topBar: "linear-gradient(90deg, #F59E0B 0%, #C2410C 52%, #451A03 100%)",
    iconBox: "bg-[#FFF3EB] border-[#FED7AA] text-[#C2410C]",
    heading: "text-[#451A03]",
    body: "text-amber-950/70",
    usageBoxBg: "linear-gradient(135deg, #7C2D12 0%, #451A03 62%, #290E02 100%)",
    usageBoxBorder: "border-[#C2410C]",
    usageLabel: "text-[#FDBA74]",
    usagePillBorder: "border-[#EA580C]",
    usageSub: "text-[#FFEDD5]/85",
    btnGradient: "linear-gradient(102deg, #EA580C 0%, #C2410C 52%, #9A3412 100%)",
    btnShadow: "shadow-[0_6px_16px_-4px_rgba(194,65,12,0.42)]",
    closeHover: "hover:bg-[#FFF3EB] hover:text-[#451A03]",
    shieldIcon: "text-[#C2410C]",
  },
  obsidian: {
    border: "border-[#EAE2D3]",
    topBar: "linear-gradient(90deg, #F59E0B 0%, #B45309 50%, #141210 100%)",
    iconBox: "bg-amber-50 border-amber-200 text-[#B45309]",
    heading: "text-[#141210]",
    body: "text-[#57534E]",
    usageBoxBg: "linear-gradient(135deg, #2B1D0E 0%, #141210 62%, #0D0B09 100%)",
    usageBoxBorder: "border-[#5C3A16]",
    usageLabel: "text-[#FBBF24]",
    usagePillBorder: "border-[#D97706]",
    usageSub: "text-[#D6CEC2]",
    btnGradient: "linear-gradient(102deg, #D97706 0%, #B45309 52%, #92400E 100%)",
    btnShadow: "shadow-[0_6px_16px_-4px_rgba(180,83,9,0.45)]",
    closeHover: "hover:bg-stone-100 hover:text-[#141210]",
    shieldIcon: "text-emerald-600",
  },
};

export function UpgradePlanModal() {
  const [detail, setDetail] = useState<PlanLimitDetail | null>(null);
  const { isVehicleTheme, isSubscriptionTheme, isDocumentTheme, isDashboardTheme } = useWorkspace();

  useEffect(() => {
    const handleLimit = (e: Event) => {
      const custom = e as CustomEvent<PlanLimitDetail>;
      setDetail(custom.detail || { message: "You've reached your current plan limit." });
    };
    window.addEventListener("myvello:plan_limit_reached", handleLimit);
    return () => window.removeEventListener("myvello:plan_limit_reached", handleLimit);
  }, []);

  if (!detail) return null;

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

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs"
      onClick={() => setDetail(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "w-full max-w-[440px] rounded-[24px] bg-white border shadow-[0_24px_56px_-14px_rgba(20,18,16,0.3)] overflow-hidden relative",
          t.border
        )}
      >
        {/* Top Module-Themed Accent Bar */}
        <div className="h-1.5 w-full" style={{ backgroundImage: t.topBar }} />

        <button
          type="button"
          onClick={() => setDetail(null)}
          aria-label="Close"
          className={cn(
            "absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-stone-400 cursor-pointer transition-colors",
            t.closeHover
          )}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-7 text-center">
          <div
            className={cn(
              "mx-auto mb-3.5 w-12 h-12 rounded-2xl border flex items-center justify-center",
              t.iconBox
            )}
          >
            <Crown className="w-6 h-6" />
          </div>

          <h2 className={cn("text-[22px] font-black tracking-tight leading-tight", t.heading)}>
            {detail.quota_mode === "monthly_add" ? `Monthly ${meta.title}` : meta.title}
          </h2>
          <p className={cn("mt-2 text-[13.5px] leading-relaxed", t.body)}>
            {detail.quota_mode === "monthly_add" ? (
              <>
                You&apos;ve added all <strong>{detail.limit} new {meta.noun}</strong> included this month on{" "}
                <strong>MyVello Pro (Yearly)</strong>. Unused slots do not roll over.
              </>
            ) : detail.plan_id === "pro" ? (
              <>
                You&apos;ve used all available <strong>{meta.noun}</strong> on <strong>MyVello Pro</strong>. Switch to Yearly for fresh monthly slots or go <strong>Ultra</strong> for Unlimited!
              </>
            ) : (
              <>
                You&apos;ve used all available <strong>{meta.noun}</strong> on your current plan. Upgrade to unlock higher limits across all modules.
              </>
            )}
          </p>

          {/* Module-Themed Usage Box */}
          {typeof detail.used === "number" && typeof detail.limit === "number" && (
            <div
              className={cn("mt-5 rounded-[18px] border p-5 text-center", t.usageBoxBorder)}
              style={{ backgroundImage: t.usageBoxBg }}
            >
              <p className={cn("text-[10px] font-bold uppercase tracking-[2px] mb-2.5", t.usageLabel)}>
                {detail.quota_mode === "monthly_add"
                  ? "This Month's Add Quota"
                  : "Current Plan Usage"}
              </p>
              <div
                className={cn(
                  "inline-block bg-white border-2 rounded-xl px-6 py-2 text-2xl font-black tabular-nums tracking-wide",
                  t.usagePillBorder,
                  t.heading
                )}
              >
                {detail.used} / {detail.limit}
              </div>
              <p className={cn("text-[11px] font-medium mt-2.5", t.usageSub)}>
                {detail.quota_mode === "monthly_add" && detail.resets_at
                  ? `Next +${detail.limit} slots unlock on ${new Date(detail.resets_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · Or go Ultra`
                  : "Upgrade anytime • Instant activation"}
              </p>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2">
            <Link
              href={
                detail.returnTo && detail.returnTo.startsWith("/") && !detail.returnTo.startsWith("//")
                  ? `/account/billing?returnTo=${encodeURIComponent(detail.returnTo)}`
                  : "/account/billing"
              }
              onClick={() => setDetail(null)}
              className={cn(
                "w-full h-11 rounded-xl text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95",
                t.btnShadow
              )}
              style={{ backgroundImage: t.btnGradient }}
            >
              <span>Upgrade Plan</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setDetail(null)}
              className={cn(
                "w-full h-9 rounded-xl text-xs font-bold text-stone-500 cursor-pointer transition-colors",
                t.closeHover
              )}
            >
              Maybe Later
            </button>
          </div>

          <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-400">
            <ShieldCheck className={cn("w-3.5 h-3.5", t.shieldIcon)} />
            Your existing {meta.noun} remain safe &amp; accessible.
          </p>
        </div>
      </div>
    </div>
  );
}
