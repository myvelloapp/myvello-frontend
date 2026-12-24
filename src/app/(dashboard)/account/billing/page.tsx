"use client";

import React, { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Script from "next/script";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { billingService, BillingStatusData } from "@/services/billingService";
import { useAuth } from "@/modules/authentication/AuthContext";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Crown,
  Infinity as InfinityIcon,
  Loader2,
  Receipt,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function planBadgeStyle(planId: string): string {
  const id = planId.toLowerCase();
  if (id === "ultra") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (id === "pro") {
    return "bg-amber-50 text-[#92400E] border-amber-300";
  }
  return "bg-stone-100 text-stone-600 border-stone-200";
}

function formatLimit(limit?: number, unit?: string): string {
  if (typeof limit !== "number" || limit < 0) return "Unlimited";
  if (unit === "MB" && limit >= 1024) {
    return `${(limit / 1024).toFixed(limit % 1024 === 0 ? 0 : 1)} GB`;
  }
  return unit ? `${limit} ${unit}` : String(limit);
}

function BillingContent() {
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const initialBilling = searchParams.get("billing") === "monthly" ? "monthly" : "yearly";
  const requestedPlan = searchParams.get("plan") || "";

  const [data, setData] = useState<BillingStatusData | null>(null);
  const [billing, setBilling] = useState<"monthly" | "yearly">(initialBilling);
  const [loading, setLoading] = useState(true);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [rzpReady, setRzpReady] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await billingService.getStatus();
      setData(res);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Could not load billing status.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCheckout = async (planId: string) => {
    setPayingPlanId(planId);
    setError(null);
    setSuccess(null);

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
        theme: { color: "#141210" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await billingService.verifyPayment(response);
            setSuccess(`Successfully upgraded to ${order.plan_name}!`);
            await refreshUser().catch(() => {});
            await load();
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

  const quotaRows = data
    ? [
        { label: "EMI & Loan Records", used: data.usage.emis, limit: data.current_plan.limits.emis },
        { label: "Vehicles (Garage)", used: data.usage.vehicles, limit: data.current_plan.limits.vehicles },
        { label: "Subscriptions", used: data.usage.subscriptions, limit: data.current_plan.limits.subscriptions },
        { label: "Document Vault Items", used: data.usage.documents, limit: data.current_plan.limits.documents },
        { label: "Family Members", used: data.usage.family_members, limit: data.current_plan.limits.family_members },
        { label: "Cloud Vault Storage", used: data.usage.storage_mb, limit: data.current_plan.limits.storage_mb, unit: "MB" },
      ]
    : [];

  return (
    <DashboardLayout>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="lazyOnload"
        onLoad={() => setRzpReady(true)}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-[#141210] mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Account
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#141210]">
              Plan &amp; Billing
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
              Track your live quota usage, upgrade your plan, and view payment history.
            </p>
          </div>
          {data?.razorpay.test_mode && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[#92400E] text-[11px] font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              Razorpay Test Mode
            </span>
          )}
        </div>

        {data?.current_plan.in_grace_period && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-[#92400E] text-xs sm:text-sm font-bold flex items-center gap-2.5">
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

        {success && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading || !data ? (
          <div className="space-y-4">
            <div className="h-36 rounded-3xl bg-white border border-[#E7E5E0] animate-pulse" />
            <div className="h-64 rounded-3xl bg-white border border-[#E7E5E0] animate-pulse" />
          </div>
        ) : (
          <>
            {/* Current Plan Summary */}
            <div className="bg-white rounded-3xl border border-[#E7E5E0] p-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#141210] text-amber-400 flex items-center justify-center shrink-0">
                  <Crown className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-black text-[#141210]">
                      {data.current_plan.name}
                    </h2>
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider border",
                        planBadgeStyle(currentPlanId)
                      )}
                    >
                      {currentPlanId}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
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

              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                Secure Razorpay Payments
              </div>
            </div>

            {/* Live Quota Usage Bars */}
            <div className="bg-white rounded-3xl border border-[#E7E5E0] p-6 shadow-2xs">
              <h3 className="text-xs font-black uppercase tracking-wider text-stone-500 mb-4">
                Live Usage vs Plan Quotas
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                      className="rounded-2xl bg-[#FAF8F4] border border-[#EDE8DF] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#141210] truncate">{row.label}</span>
                        <span className="font-extrabold tabular-nums text-stone-600 shrink-0">
                          {isUnlimited ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <InfinityIcon className="w-3.5 h-3.5" /> Unlimited
                            </span>
                          ) : (
                            `${row.used}${row.unit ? ` ${row.unit}` : ""} / ${formatLimit(
                              row.limit,
                              row.unit
                            )}`
                          )}
                        </span>
                      </div>
                      {!isUnlimited && (
                        <div className="h-2 rounded-full bg-stone-200/80 overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              nearLimit ? "bg-rose-500" : "bg-[#B45309]"
                            )}
                            style={{ width: `${Math.max(pct, row.used > 0 ? 6 : 0)}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Upgrade Plans */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-black text-[#141210]">Upgrade or Switch Plan</h3>
                <div className="inline-flex p-1 rounded-xl bg-white border border-[#E7E5E0]">
                  {(["monthly", "yearly"] as const).map((cycle) => (
                    <button
                      key={cycle}
                      type="button"
                      onClick={() => setBilling(cycle)}
                      className={cn(
                        "px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer transition-all",
                        billing === cycle ? "bg-[#141210] text-white" : "text-stone-600"
                      )}
                    >
                      {cycle}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.plans
                  .filter((p) => p.status !== "hidden")
                  .map((plan) => {
                    const price = billing === "yearly" ? plan.price_yearly : plan.price_monthly;
                    const isCurrent = plan.id === currentPlanId;
                    const isRequested = plan.id === requestedPlan && !isCurrent;
                    const isFree = price <= 0;

                    return (
                      <div
                        key={plan.id}
                        className={cn(
                          "rounded-3xl border p-5 flex flex-col bg-white shadow-2xs",
                          isRequested
                            ? "border-[#B45309] ring-2 ring-amber-500/20"
                            : plan.highlighted
                            ? "border-[#141210]"
                            : "border-[#E7E5E0]"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-base font-black text-[#141210]">{plan.name}</h4>
                          {isCurrent ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold">
                              Active
                            </span>
                          ) : plan.badge ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[#92400E] text-[10px] font-extrabold">
                              {plan.badge}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-stone-500 mt-1 min-h-[32px]">{plan.tagline}</p>
                        <div className="mt-4 mb-5 flex items-baseline gap-1">
                          <span className="text-3xl font-black text-[#141210] tabular-nums">
                            {isFree ? "Free" : `${symbol}${price}`}
                          </span>
                          {!isFree && (
                            <span className="text-xs font-semibold text-stone-500">
                              / {billing === "yearly" ? "year" : "month"}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={isCurrent || isFree || payingPlanId === plan.id || !data.razorpay.configured}
                          onClick={() => void handleCheckout(plan.id)}
                          className={cn(
                            "w-full h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed",
                            isCurrent
                              ? "bg-stone-100 text-stone-500"
                              : isFree
                              ? "bg-stone-100 text-stone-500"
                              : "bg-[#141210] hover:bg-stone-800 text-white disabled:opacity-60"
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
                              Upgrade with Razorpay
                            </>
                          )}
                        </button>

                        <ul className="mt-4 space-y-2 flex-1">
                          {(plan.features || []).slice(0, 6).map((f, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-stone-600">
                              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Payment History */}
            <div className="bg-white rounded-3xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
              <div className="px-6 py-4 border-b border-stone-100 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#B45309]" />
                <h3 className="text-sm font-black text-[#141210]">Payment History</h3>
              </div>
              {data.transactions.length === 0 ? (
                <p className="p-6 text-xs text-stone-500 text-center">
                  No payments yet. Your receipts will appear here after upgrading.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-stone-100 bg-[#FAF8F4]/70 text-[10.5px] font-black uppercase tracking-wider text-stone-500">
                        <th className="py-3 px-6">Date</th>
                        <th className="py-3 px-4">Plan</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-6 text-right">Payment ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {data.transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-3 px-6 font-medium text-stone-600 whitespace-nowrap">
                            {tx.created_at
                              ? new Date(tx.created_at).toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "—"}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#141210] uppercase">
                            {tx.plan_id} · {tx.billing_cycle}
                          </td>
                          <td className="py-3 px-4 font-bold tabular-nums">
                            {tx.currency === "USD" ? "$" : "₹"}
                            {tx.amount}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-extrabold border capitalize",
                                tx.status === "paid"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : tx.status === "pending"
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              )}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className="py-3 px-6 text-right font-mono text-[11px] text-stone-500">
                            {tx.gateway_payment_id || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
      {/* Suppress unused warning while ensuring script loads cleanly */}
      {rzpReady ? null : null}
    </DashboardLayout>
  );
}

export default function AccountBillingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-[#FDFBF7] text-xs font-bold text-stone-500">
          Loading billing...
        </div>
      }
    >
      <BillingContent />
    </Suspense>
  );
}
