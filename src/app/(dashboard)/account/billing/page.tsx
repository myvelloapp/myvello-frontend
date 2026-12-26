"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Script from "next/script";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BackButton } from "@/components/common/BackButton";
import { ProfileHeroCard } from "@/components/account/ProfileHeroCard";
import { BillingBodySkeleton, BillingPageSkeleton } from "@/components/account/BillingSkeleton";
import { PlanBadge, normalizePlanId } from "@/components/admin/PlanBadge";
import { billingService, BillingStatusData } from "@/services/billingService";
import { getCachedBillingStatus, setCachedBillingStatus, notifyQuotaChanged } from "@/hooks/usePlanQuota";
import { listenQuickSync, shouldRefetchOnFocus } from "@/lib/quickSync";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useToast } from "@/context/ToastContext";
import { clearPostAuthRedirect } from "@/lib/postAuthRedirect";
import {
  AlertCircle,
  CreditCard,
  ShieldCheck,
} from "lucide-react";
import {
  ArrowRight,
  Check,
  Crown,
  Infinity as InfinityIcon,
  Loader2,
  Menu,
  Receipt,
} from "@/components/icons/SolarIcons";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function formatLimit(limit?: number, unit?: string): string {
  if (typeof limit !== "number" || limit < 0) return "Unlimited";
  if (unit === "MB" && limit >= 1024) {
    return `${(limit / 1024).toFixed(limit % 1024 === 0 ? 0 : 1)} GB`;
  }
  return unit ? `${limit} ${unit}` : String(limit);
}

function BillingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const rawReturnTo = searchParams.get("returnTo") || "";
  const safeReturnTo =
    rawReturnTo.startsWith("/") && !rawReturnTo.startsWith("//") ? rawReturnTo : "";

  useEffect(() => {
    // Once an onboarded user reaches Plan & Billing, clear any stale post-auth redirect
    if (user?.has_completed_onboarding) {
      clearPostAuthRedirect();
    }
  }, [user?.has_completed_onboarding]);
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const pickTheme = <T,>(emi: T, sub: T, doc: T, veh: T, obs: T): T =>
    isDashboardTheme
      ? obs
      : isVehicleTheme
      ? veh
      : isDocumentTheme
      ? doc
      : isSubscriptionTheme
      ? sub
      : emi;

  // Dynamic theme tokens so Garage (maroon), EMIs (emerald), Subscriptions (violet),
  // Documents (amber-orange), and Dashboard (obsidian) all feel 100% native here.
  const theme = {
    heading: pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]"),
    accentText: pickTheme("text-[#047857]", "text-[#5B21B6]", "text-[#C2410C]", "text-[#881337]", "text-[#B45309]"),
    accentBg: pickTheme("bg-[#02361B]", "bg-[#5B21B6]", "bg-[#C2410C]", "bg-[#881337]", "bg-[#141210]"),
    accentBgHover: pickTheme("hover:bg-[#03542B]", "hover:bg-[#4C1D95]", "hover:bg-[#9A3412]", "hover:bg-[#6D0F2C]", "hover:bg-stone-800"),
    barFill: pickTheme("bg-emerald-600", "bg-[#5B21B6]", "bg-[#C2410C]", "bg-[#881337]", "bg-[#B45309]"),
    cardShell: pickTheme(
      "border-emerald-100/90 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]",
      "border-violet-100/90 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]",
      "border-amber-100/90 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]",
      "border-[#F7E5E9] shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]",
      "border-[#E7E5E0] shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]"
    ),
    menuShadow: pickTheme(
      "shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] text-[#02361B]",
      "shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)] text-[#1E1042]",
      "shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] text-[#451A03]",
      "shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)] text-[#4A0D1D]",
      "shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)] text-[#141210]"
    ),
    activeTab: pickTheme(
      "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8]",
      "bg-[#EFE7FE] text-[#1E1042] border-[#DBC9FA]",
      "bg-[#FFF3EB] text-[#451A03] border-orange-200/90",
      "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4]",
      "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4]"
    ),
    hoverTab: pickTheme(
      "hover:text-[#02361B]",
      "hover:text-[#1E1042]",
      "hover:text-[#451A03]",
      "hover:text-[#4A0D1D]",
      "hover:text-[#141210]"
    ),
    softPanel: pickTheme(
      "bg-[#E9F9EF]/45 border-[#CBEFE0]/90",
      "bg-[#EFE7FE]/45 border-[#DDD6FE]/90",
      "bg-[#FFF3EB]/55 border-[#FED7AA]/90",
      "bg-[#FCEEF1]/55 border-[#F5D5DC]",
      "bg-[#FAF8F4] border-[#E7E5E0]"
    ),
    softHeader: pickTheme(
      "bg-[#E9F9EF]/60 border-[#CBEFE0]/70",
      "bg-[#EFE7FE]/60 border-[#DDD6FE]/70",
      "bg-[#FFF3EB]/75 border-[#FED7AA]/75",
      "bg-[#FCEEF1]/70 border-[#F5D5DC]",
      "bg-[#FAF8F4]/80 border-stone-100"
    ),
    softBorder: pickTheme(
      "border-emerald-100",
      "border-violet-100",
      "border-orange-100",
      "border-[#F5D5DC]",
      "border-[#EDE8DF]"
    ),
    rowHover: pickTheme(
      "hover:bg-[#E9F9EF]/35",
      "hover:bg-[#EFE7FE]/35",
      "hover:bg-[#FFF3EB]/40",
      "hover:bg-[#FCEEF1]/40",
      "hover:bg-[#FAF8F4]/60"
    ),
    primaryBtnShadow: pickTheme(
      "shadow-[0_6px_16px_-6px_rgba(2,54,27,0.35)]",
      "shadow-[0_6px_16px_-6px_rgba(91,33,182,0.35)]",
      "shadow-[0_6px_16px_-6px_rgba(194,65,12,0.35)]",
      "shadow-[0_6px_16px_-6px_rgba(136,19,55,0.35)]",
      "shadow-[0_6px_16px_-6px_rgba(20,18,16,0.28)]"
    ),
    razorpayColor: pickTheme("#02361B", "#5B21B6", "#C2410C", "#881337", "#141210"),
  };

  const initialBilling = searchParams.get("billing") === "monthly" ? "monthly" : "yearly";
  const requestedPlan = searchParams.get("plan") || "";

  const cachedBilling = getCachedBillingStatus(user?.id);
  const [data, setData] = useState<BillingStatusData | null>(cachedBilling);
  const [billing, setBilling] = useState<"monthly" | "yearly">(initialBilling);
  const [loading, setLoading] = useState(!cachedBilling);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastFetchAtRef = useRef<number>(0);

  const load = useCallback(async (isSilent = false) => {
    const warm = getCachedBillingStatus(user?.id);
    if (!isSilent && !warm) {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await billingService.getStatus();
      lastFetchAtRef.current = Date.now();
      setData(res);
      if (user?.id) {
        const planKey = (user as { current_plan_id?: string }).current_plan_id || res.current_plan?.id || "";
        setCachedBillingStatus(user.id, planKey, res);
      }
    } catch (err: unknown) {
      if (!warm) {
        const e = err as { response?: { data?: { message?: string } } };
        setError(e?.response?.data?.message || "Could not load billing status.");
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load(Boolean(getCachedBillingStatus(user?.id)));
  }, [load, user?.id]);

  useEffect(() => {
    const unsub = listenQuickSync(["quota"], () => {
      if (Date.now() - lastFetchAtRef.current < 400) return;
      void load(true);
    });
    const onFocus = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      void load(true);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  const handleCheckout = async (planId: string) => {
    setPayingPlanId(planId);
    setError(null);

    try {
      const order = await billingService.createOrder(planId, billing);

      if (!window.Razorpay) {
        throw new Error("Razorpay checkout script is still loading. Please try again in a second.");
      }

      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: "MyVello app",
        description: `${order.plan_name} (${billing === "yearly" ? "Yearly" : "Monthly"})`,
        order_id: order.order_id,
        prefill: order.prefill,
        theme: { color: theme.razorpayColor },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await billingService.verifyPayment(response);
            notifyQuotaChanged();
            await refreshUser().catch(() => {});
            await load(true);
            if (safeReturnTo) {
              showToast(`Upgraded to ${order.plan_name}! Taking you back...`, "success");
              window.setTimeout(() => {
                router.push(safeReturnTo);
              }, 900);
            } else {
              showToast(`Successfully upgraded to ${order.plan_name}!`, "success");
            }
          } catch (verifyErr: unknown) {
            const ve = verifyErr as { response?: { data?: { message?: string } } };
            setError(ve?.response?.data?.message || "Payment verification failed.");
          } finally {
            setPayingPlanId(null);
          }
        },
        modal: {
          ondismiss: () => setPayingPlanId(null),
        },
      });

      rzp.open();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      setError(e?.response?.data?.message || e?.message || "Could not start checkout.");
      setPayingPlanId(null);
    }
  };

  const symbol = data?.currency === "USD" ? "$" : "₹";
  const currentPlanId = data?.current_plan.id || "free";
  const currentTier = normalizePlanId(currentPlanId);

  const maxYearlySavePct = useMemo(() => {
    if (!data?.plans?.length) return 0;
    let maxSave = 0;
    for (const p of data.plans) {
      const fullYear = p.price_monthly * 12;
      if (fullYear > 0 && p.price_yearly < fullYear) {
        const pct = Math.round(((fullYear - p.price_yearly) / fullYear) * 100);
        if (pct > maxSave) maxSave = pct;
      }
    }
    return maxSave;
  }, [data?.plans]);

  const isMonthlyAddMode = data?.current_plan.quota_mode === "monthly_add";
  const quotaRows: Array<{ label: string; used: number; limit?: number; unit?: string; hint?: string }> = data
    ? [
        {
          label: isMonthlyAddMode ? "EMIs (this month)" : "EMIs & Loans",
          used: isMonthlyAddMode ? (data.monthly_usage?.emis ?? 0) : data.usage.emis,
          limit: isMonthlyAddMode ? data.current_plan.monthly_quotas?.emis : data.current_plan.limits.emis,
          hint: isMonthlyAddMode ? `${data.usage.emis} total active` : undefined,
        },
        {
          label: isMonthlyAddMode ? "Vehicles (this month)" : "Vehicles",
          used: isMonthlyAddMode ? (data.monthly_usage?.vehicles ?? 0) : data.usage.vehicles,
          limit: isMonthlyAddMode ? data.current_plan.monthly_quotas?.vehicles : data.current_plan.limits.vehicles,
          hint: isMonthlyAddMode ? `${data.usage.vehicles} total active` : undefined,
        },
        {
          label: isMonthlyAddMode ? "Subscriptions (this mo)" : "Subscriptions",
          used: isMonthlyAddMode ? (data.monthly_usage?.subscriptions ?? 0) : data.usage.subscriptions,
          limit: isMonthlyAddMode ? data.current_plan.monthly_quotas?.subscriptions : data.current_plan.limits.subscriptions,
          hint: isMonthlyAddMode ? `${data.usage.subscriptions} total active` : undefined,
        },
        {
          label: isMonthlyAddMode ? "Documents (this mo)" : "Documents",
          used: isMonthlyAddMode ? (data.monthly_usage?.documents ?? 0) : data.usage.documents,
          limit: isMonthlyAddMode ? data.current_plan.monthly_quotas?.documents : data.current_plan.limits.documents,
          hint: isMonthlyAddMode ? `${data.usage.documents} total active` : undefined,
        },
        { label: "Family Members", used: data.usage.family_members, limit: data.current_plan.limits.family_members },
      ]
    : [];

  return (
    <DashboardLayout>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="lazyOnload"
      />

      <div className="relative pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip min-h-dvh">
        <div className="relative z-10 max-w-[1360px] mx-auto space-y-3.5 sm:space-y-4">
          {/* Single-Row Mobile Top Bar (Matches Account, My Groups & Reminders 1:1) */}
          <div className="lg:hidden flex items-center justify-between gap-2.5 pb-0.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <BackButton fallback="/account" />
              <h1 className={cn("text-[15px] sm:text-lg font-black tracking-tight truncate", theme.heading)}>
                Account
              </h1>
            </div>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("myvello:open_mobile_menu"));
                }
              }}
              aria-label="Open navigation menu"
              title="Menu"
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0",
                theme.menuShadow
              )}
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Desktop Heading (Matches /account 1:1) */}
          <div className="hidden lg:flex items-center justify-between gap-4 lg:pb-0.5">
            <h1 className={cn("text-3xl font-black tracking-tight leading-tight", theme.heading)}>
              Account
            </h1>
          </div>

          {/* Shared Top Profile Card (1:1 Continuity with Settings & Payment History) */}
          <ProfileHeroCard />

          {/* Unified Pure-White Tabbed Card (Adapts to active workspace module theme!) */}
          <div className={cn("bg-white rounded-[22px] border", theme.cardShell)}>
            {/* Signature Pill Tabs Header inside the White Card */}
            <ScrollFadeRow
              className="border-b border-slate-100"
              scrollClassName="px-4 sm:px-6 pt-3 sm:pt-3.5 pb-2.5"
            >
              <div
                role="tablist"
                aria-label="Account sections"
                className="flex items-center gap-1.5 w-max min-w-full sm:w-auto"
              >
                <Link
                  href="/account?tab=settings"
                  className={cn(
                    "px-4 py-1.5 rounded-full text-[12.5px] sm:text-[13px] whitespace-nowrap transition-all inline-flex items-center justify-center border bg-transparent border-transparent text-slate-600 hover:bg-slate-50 font-semibold",
                    theme.hoverTab
                  )}
                >
                  Settings
                </Link>

                <Link
                  href="/account?tab=history"
                  className={cn(
                    "px-4 py-1.5 rounded-full text-[12.5px] sm:text-[13px] whitespace-nowrap transition-all inline-flex items-center justify-center border bg-transparent border-transparent text-slate-600 hover:bg-slate-50 font-semibold",
                    theme.hoverTab
                  )}
                >
                  Payment History
                </Link>

                <span
                  role="tab"
                  aria-selected="true"
                  className={cn(
                    "px-4 py-1.5 rounded-full text-[12.5px] sm:text-[13px] whitespace-nowrap inline-flex items-center justify-center gap-1.5 border font-bold shadow-2xs",
                    theme.activeTab
                  )}
                >
                  <Crown className={cn("w-3.5 h-3.5", theme.accentText)} />
                  <span>Plan &amp; Billing</span>
                </span>
              </div>
            </ScrollFadeRow>

            {/* Tab Content Body */}
            <div className="p-4 sm:p-6 space-y-6">
              {data?.current_plan.in_grace_period && (
                <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50 border border-amber-300 text-[#92400E] text-xs sm:text-sm font-bold flex items-center gap-2.5">
                  <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0" />
                  <span>
                    Your <strong>{data.current_plan.name}</strong> plan has expired. You have{" "}
                    <strong>
                      {data.current_plan.grace_days_left} day{data.current_plan.grace_days_left === 1 ? "" : "s"}
                    </strong>{" "}
                    left in your grace period to renew without pausing new additions.
                  </span>
                </div>
              )}

              {error && (
                <div className="p-3.5 sm:p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold flex items-center gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {loading || !data ? (
                <BillingBodySkeleton />
              ) : (
                <>
                  {/* Top Executive Row: Current Plan + Live Usage Quotas */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    {/* Left: Current Plan Hero Card (Adapts to active module theme; Ultra stays iconic Obsidian) */}
                    <div
                      className={cn(
                        "lg:col-span-5 rounded-2xl border p-5 flex flex-col justify-between gap-5",
                        currentTier === "ultra"
                          ? "bg-[#141210] border-[#292524] text-white"
                          : theme.softPanel
                      )}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div
                          className={cn(
                            "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border",
                            currentTier === "ultra"
                              ? "bg-amber-400/15 border-amber-400/30 text-amber-300"
                              : cn(theme.accentBg, "border-transparent text-white")
                          )}
                        >
                          <Crown className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={cn(
                              "text-[10.5px] font-bold uppercase tracking-[0.14em]",
                              currentTier === "ultra" ? "text-stone-400" : theme.accentText
                            )}
                          >
                            Current Plan
                          </p>
                          <div className="flex items-center gap-2 flex-wrap mt-0.5">
                            <h2
                              className={cn(
                                "text-xl font-black tracking-tight truncate",
                                currentTier === "ultra" ? "text-white" : theme.heading
                              )}
                            >
                              {data.current_plan.name}
                            </h2>
                            <PlanBadge
                              planId={currentPlanId}
                              className={
                                currentTier === "ultra"
                                  ? "bg-white/10 border-amber-400/35 text-amber-300"
                                  : undefined
                              }
                            />
                          </div>
                          <p
                            className={cn(
                              "text-xs mt-1",
                              currentTier === "ultra" ? "text-stone-300" : "text-stone-500"
                            )}
                          >
                            {data.current_plan.expires_at
                              ? `Active until ${new Date(data.current_plan.expires_at).toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })}`
                              : "Free forever plan — upgrade anytime for higher limits."}
                          </p>
                        </div>
                      </div>

                      <div
                        className={cn(
                          "flex items-center justify-between gap-2.5 flex-wrap pt-3 border-t",
                          currentTier === "ultra" ? "border-white/10" : "border-black/5"
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border",
                            currentTier === "ultra"
                              ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                              : "bg-white/90 border-emerald-200 text-emerald-700"
                          )}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Secure Razorpay
                        </span>

                        <a
                          href="#plans-grid"
                          className={cn(
                            "inline-flex items-center gap-1 text-xs font-bold transition-opacity hover:opacity-80",
                            currentTier === "ultra" ? "text-amber-300" : theme.accentText
                          )}
                        >
                          <span>{currentTier === "ultra" ? "View plans" : "Compare plans"}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>

                    {/* Right: Live Usage vs Plan Quotas */}
                    <div className={cn("lg:col-span-7 rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-3", theme.softPanel)}>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h3 className={cn("text-[11px] font-black uppercase tracking-wider", theme.accentText)}>
                          {isMonthlyAddMode ? "This Month's Add Quota (No Rollover)" : "Live Usage vs Plan Quotas"}
                        </h3>
                        <span className="text-[11px] font-semibold text-stone-400">
                          {isMonthlyAddMode && data.current_plan.cycle_resets_at
                            ? `Resets ${new Date(data.current_plan.cycle_resets_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
                            : "Real-time"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {quotaRows.map((row) => {
                          const isUnlimited = typeof row.limit !== "number" || row.limit < 0;
                          const pct =
                            !isUnlimited && row.limit && row.limit > 0
                              ? Math.min(100, Math.round((row.used / row.limit) * 100))
                              : 0;
                          const nearLimit = !isUnlimited && pct >= 80;

                          return (
                            <div
                              key={row.label}
                              className={cn("rounded-xl bg-white border p-3 flex flex-col justify-between gap-2", theme.softBorder)}
                            >
                              <div className="space-y-0.5">
                                <p className="text-[11px] font-bold text-stone-500 truncate">
                                  {row.label}
                                </p>
                                <p className={cn("text-[13px] font-black tabular-nums", theme.heading)}>
                                  {isUnlimited ? (
                                    <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-extrabold">
                                      <InfinityIcon className="w-3.5 h-3.5" />
                                      Unlimited
                                    </span>
                                  ) : (
                                    <>
                                      {row.used}
                                      {row.unit ? <span className="text-[10.5px] font-semibold text-stone-500 ml-0.5">{row.unit}</span> : null}
                                      <span className="text-[11px] font-semibold text-stone-400">
                                        {" "}/ {formatLimit(row.limit, row.unit)}
                                      </span>
                                    </>
                                  )}
                                </p>
                                {row.hint && (
                                  <p className="text-[10px] font-medium text-stone-400 tabular-nums">
                                    {row.hint}
                                  </p>
                                )}
                              </div>
                              {!isUnlimited ? (
                                <div className="h-1.5 rounded-full bg-slate-200/75 overflow-hidden">
                                  <div
                                    className={cn(
                                      "h-full rounded-full",
                                      nearLimit ? "bg-rose-500" : theme.barFill
                                    )}
                                    style={{ width: `${Math.max(pct, row.used > 0 ? 5 : 0)}%` }}
                                  />
                                </div>
                              ) : (
                                <div className="h-1.5 rounded-full bg-emerald-100 overflow-hidden">
                                  <div className="h-full w-full bg-emerald-500/50 rounded-full" />
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* 6th Balanced Trust Tile — fills grid evenly on both desktop (3x2) & mobile (2x3) */}
                        <div className={cn("rounded-xl bg-white border p-3 flex flex-col justify-between gap-2", theme.softBorder)}>
                          <div className="space-y-0.5">
                            <p className="text-[11px] font-bold text-stone-500 truncate">
                              Vault Security
                            </p>
                            <p className={cn("text-[13px] font-black", theme.heading)}>
                              <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-extrabold">
                                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                AES-256 Encrypted
                              </span>
                            </p>
                          </div>
                          <div className="h-1.5 rounded-full bg-emerald-100 overflow-hidden">
                            <div className="h-full w-full bg-emerald-500/60 rounded-full" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Plans Comparison Section */}
                  <div id="plans-grid" className="space-y-4 scroll-mt-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className={cn("text-base sm:text-lg font-black", theme.heading)}>
                          Upgrade or Switch Plan
                        </h3>
                        <p className="text-xs text-stone-500 mt-0.5">
                          All core features included on every plan — scale only as your records grow.
                        </p>
                      </div>

                      <div className={cn("inline-flex items-center p-1 rounded-xl border", theme.softPanel)}>
                        {(["monthly", "yearly"] as const).map((cycle) => (
                          <button
                            key={cycle}
                            type="button"
                            onClick={() => setBilling(cycle)}
                            className={cn(
                              "px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer transition-all inline-flex items-center gap-1.5",
                              billing === cycle
                                ? cn(theme.accentBg, "text-white shadow-2xs")
                                : cn("text-stone-600", theme.hoverTab)
                            )}
                          >
                            <span>{cycle}</span>
                            {cycle === "yearly" && maxYearlySavePct > 0 && (
                              <span
                                className={cn(
                                  "px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold",
                                  billing === "yearly"
                                    ? "bg-white/20 text-white"
                                    : "bg-emerald-50 text-emerald-700"
                                )}
                              >
                                -{maxYearlySavePct}%
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                      {data.plans
                        .filter((p) => p.status !== "hidden")
                        .map((plan) => {
                          const price = billing === "yearly" ? plan.price_yearly : plan.price_monthly;
                          const isCurrent = plan.id === currentPlanId;
                          const isRequested = plan.id === requestedPlan && !isCurrent;
                          const isFree = price <= 0;
                          const tier = normalizePlanId(plan.id);
                          const isUltra = tier === "ultra";
                          const isPro = tier === "pro";

                          const fullYear = plan.price_monthly * 12;
                          const savePct =
                            billing === "yearly" && fullYear > 0 && plan.price_yearly < fullYear
                              ? Math.round(((fullYear - plan.price_yearly) / fullYear) * 100)
                              : 0;

                          return (
                            <div
                              key={plan.id}
                              className={cn(
                                "rounded-2xl border flex flex-col overflow-hidden bg-white shadow-2xs",
                                isRequested
                                  ? "border-[#B45309] ring-2 ring-amber-500/20"
                                  : isPro || plan.highlighted
                                  ? "border-amber-300/90 ring-1 ring-amber-500/15"
                                  : isUltra
                                  ? "border-[#141210]/30"
                                  : theme.softBorder
                              )}
                            >
                              {/* Plan Card Header */}
                              <div
                                className={cn(
                                  "p-5 border-b",
                                  isUltra
                                    ? "bg-[#141210] border-[#292524]"
                                    : isPro || plan.highlighted
                                    ? "bg-amber-50/70 border-amber-200/70"
                                    : theme.softHeader
                                )}
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <h4
                                      className={cn(
                                        "text-base font-black truncate",
                                        isUltra ? "text-white" : theme.heading
                                      )}
                                    >
                                      {plan.name}
                                    </h4>
                                    <PlanBadge
                                      planId={plan.id}
                                      className={
                                        isUltra
                                          ? "bg-white/10 border-amber-400/35 text-amber-300"
                                          : undefined
                                      }
                                    />
                                  </div>

                                  {isCurrent ? (
                                    <span
                                      className={cn(
                                        "px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0",
                                        isUltra
                                          ? "bg-emerald-500/20 border-emerald-400/35 text-emerald-300"
                                          : "bg-emerald-50 border-emerald-200 text-emerald-700"
                                      )}
                                    >
                                      Active
                                    </span>
                                  ) : plan.badge ? (
                                    <span
                                      className={cn(
                                        "px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0",
                                        isUltra
                                          ? "bg-amber-400/15 border-amber-400/35 text-amber-300"
                                          : "bg-amber-100/80 border-amber-200 text-[#92400E]"
                                      )}
                                    >
                                      {plan.badge}
                                    </span>
                                  ) : null}
                                </div>

                                <p
                                  className={cn(
                                    "text-xs mt-1.5 min-h-[32px] leading-relaxed",
                                    isUltra ? "text-stone-300" : "text-stone-500"
                                  )}
                                >
                                  {plan.tagline}
                                </p>

                                <div className="mt-4 flex items-baseline gap-1.5 flex-wrap">
                                  <span
                                    className={cn(
                                      "text-3xl font-black tabular-nums",
                                      isUltra ? "text-white" : theme.heading
                                    )}
                                  >
                                    {isFree ? "Free" : `${symbol}${price.toLocaleString("en-IN")}`}
                                  </span>
                                  {!isFree && (
                                    <span
                                      className={cn(
                                        "text-xs font-semibold",
                                        isUltra ? "text-stone-400" : "text-stone-500"
                                      )}
                                    >
                                      / {billing === "yearly" ? "year" : "month"}
                                    </span>
                                  )}
                                  {savePct > 0 && (
                                    <span
                                      className={cn(
                                        "ml-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold",
                                        isUltra
                                          ? "bg-emerald-500/20 text-emerald-300"
                                          : "bg-emerald-50 text-emerald-700"
                                      )}
                                    >
                                      Save {savePct}%
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Plan Card Body */}
                              <div className="p-5 flex-1 flex flex-col gap-4">
                                <button
                                  type="button"
                                  disabled={
                                    isCurrent ||
                                    isFree ||
                                    payingPlanId === plan.id ||
                                    !data.razorpay.configured
                                  }
                                  onClick={() => void handleCheckout(plan.id)}
                                  className={cn(
                                    "w-full h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed",
                                    isCurrent || isFree
                                      ? cn("text-stone-500 border", theme.softPanel)
                                      : isUltra
                                      ? "bg-[#141210] hover:bg-stone-800 text-white disabled:opacity-60"
                                      : cn(theme.accentBg, theme.accentBgHover, "text-white disabled:opacity-60", theme.primaryBtnShadow)
                                  )}
                                >
                                  {payingPlanId === plan.id ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      Opening Checkout...
                                    </>
                                  ) : isCurrent ? (
                                    "Current Plan"
                                  ) : isFree ? (
                                    "Included"
                                  ) : !data.razorpay.configured ? (
                                    "Razorpay Not Configured"
                                  ) : (
                                    <>
                                      <CreditCard className="w-3.5 h-3.5" />
                                      Upgrade to {plan.name.replace(/^MyVello\s+/i, "")}
                                    </>
                                  )}
                                </button>

                                <ul className="space-y-2.5 flex-1">
                                  {(plan.features || []).map((f, i) => (
                                    <li key={i} className="flex items-start gap-2 text-xs text-stone-600 leading-snug">
                                      <Check
                                        className={cn(
                                          "w-3.5 h-3.5 shrink-0 mt-0.5",
                                          isUltra ? "text-[#141210]" : theme.accentText
                                        )}
                                      />
                                      <span>{f}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    <p className="text-center text-[11.5px] font-medium text-stone-500 pt-1">
                      Deleting completed items frees your slot. Existing records can always be viewed &amp; edited &mdash; never deleted on plan expiry. Shared items from family members and your MyVello plan never count toward your limit.
                    </p>
                  </div>

                  {/* Billing Payment History */}
                  <div className={cn("rounded-2xl border overflow-hidden bg-white", theme.softBorder)}>
                    <div className={cn("px-4 sm:px-5 py-3.5 border-b flex items-center justify-between gap-2", theme.softHeader)}>
                      <div className="flex items-center gap-2">
                        <Receipt className={cn("w-4 h-4", theme.accentText)} />
                        <h3 className={cn("text-xs font-black uppercase tracking-wider", theme.heading)}>
                          Subscription Payment History
                        </h3>
                      </div>
                      <Link
                        href="/account?tab=history"
                        className={cn("text-[11px] font-bold hover:underline whitespace-nowrap", theme.accentText)}
                      >
                        All payments →
                      </Link>
                    </div>

                    {data.transactions.length === 0 ? (
                      <p className="p-8 text-xs text-stone-500 text-center font-medium">
                        No subscription payments yet. Your receipts will appear here after upgrading.
                      </p>
                    ) : (
                      <>
                        {/* Desktop Table */}
                        <div className="hidden sm:block overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-100 text-[10.5px] font-black uppercase tracking-wider text-stone-500">
                                <th className="py-3 px-5">Date</th>
                                <th className="py-3 px-4">Plan &amp; Cycle</th>
                                <th className="py-3 px-4">Amount</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-5 text-right">Payment ID</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {data.transactions.map((tx) => (
                                <tr key={tx.id} className={theme.rowHover}>
                                  <td className="py-3 px-5 font-medium text-stone-600 whitespace-nowrap">
                                    {tx.created_at
                                      ? new Date(tx.created_at).toLocaleDateString("en-IN", {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                        })
                                      : "—"}
                                  </td>
                                  <td className="py-3 px-4">
                                    <PlanBadge planId={tx.plan_id} />
                                    <span className="ml-1.5 text-[11px] text-stone-500 capitalize">
                                      {tx.billing_cycle}
                                    </span>
                                  </td>
                                  <td className={cn("py-3 px-4 font-extrabold tabular-nums", theme.heading)}>
                                    {tx.currency === "USD" ? "$" : "₹"}
                                    {tx.amount.toLocaleString("en-IN")}
                                  </td>
                                  <td className="py-3 px-4">
                                    <span
                                      className={cn(
                                        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border capitalize",
                                        tx.status === "paid"
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                          : tx.status === "pending"
                                          ? "bg-[#FAF8F4] text-stone-600 border-[#E7E5E0]"
                                          : "bg-rose-50 text-rose-700 border-rose-200"
                                      )}
                                    >
                                      <span
                                        className={cn(
                                          "w-1.5 h-1.5 rounded-full",
                                          tx.status === "paid"
                                            ? "bg-emerald-500"
                                            : tx.status === "pending"
                                            ? "bg-amber-400"
                                            : "bg-rose-500"
                                        )}
                                      />
                                      {tx.status}
                                    </span>
                                  </td>
                                  <td className="py-3 px-5 text-right font-mono text-[11px] text-stone-500">
                                    {tx.gateway_payment_id || "—"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Mobile Card List */}
                        <div className="sm:hidden divide-y divide-slate-100">
                          {data.transactions.map((tx) => (
                            <div key={tx.id} className="p-4 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <PlanBadge planId={tx.plan_id} />
                                  <span className="text-[11px] text-stone-500 capitalize font-medium">
                                    {tx.billing_cycle}
                                  </span>
                                </div>
                                <span className={cn("text-sm font-black tabular-nums", theme.heading)}>
                                  {tx.currency === "USD" ? "$" : "₹"}
                                  {tx.amount.toLocaleString("en-IN")}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="text-stone-500 font-medium">
                                  {tx.created_at
                                    ? new Date(tx.created_at).toLocaleDateString("en-IN", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                      })
                                    : "—"}
                                </span>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border capitalize",
                                    tx.status === "paid"
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : tx.status === "pending"
                                      ? "bg-[#FAF8F4] text-stone-600 border-[#E7E5E0]"
                                      : "bg-rose-50 text-rose-700 border-rose-200"
                                  )}
                                >
                                  {tx.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function AccountBillingPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout>
          <BillingPageSkeleton />
        </DashboardLayout>
      }
    >
      <BillingContent />
    </Suspense>
  );
}
