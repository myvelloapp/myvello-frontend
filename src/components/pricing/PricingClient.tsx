"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  DEFAULT_PRICING_CONFIG,
  ENTITLEMENT_CATALOG,
  LIMIT_CATALOG,
  PricingConfig,
  siteConfigService,
} from "@/services/siteConfigService";
import { useAuth } from "@/modules/authentication/AuthContext";
import { Check, Minus, Sparkles, ArrowRight } from "lucide-react";
import { ShieldCheck } from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";

function formatQuota(val: number, unit?: string): string {
  if (val < 0) return "Unlimited";
  if (unit === "MB" && val >= 1024) return `${(val / 1024).toFixed(val % 1024 === 0 ? 0 : 1)} GB`;
  return unit ? `${val} ${unit}` : String(val);
}

export function PricingClient() {
  const { isAuthenticated } = useAuth();
  const [pricing, setPricing] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);
  const [billing, setBilling] = useState<"monthly" | "yearly">("yearly");

  useEffect(() => {
    siteConfigService
      .getPublic()
      .then((cfg) => {
        if (cfg?.pricing?.plans?.length) {
          setPricing(cfg.pricing);
        }
      })
      .catch(() => {
        // Keep default plans if endpoint is unreachable
      });
  }, []);

  const symbol = pricing.currency === "USD" ? "$" : "₹";
  const visiblePlans = pricing.plans.filter((p) => p.status !== "hidden");

  return (
    <div className="min-h-dvh bg-[#FDFBF7] text-[#141210] flex flex-col">
      <Navbar />

      <main className="flex-1 pt-28 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto">
            {pricing.billing_notice && (
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1.5 text-[11.5px] font-bold text-[#92400E] mb-5">
                <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                <span>{pricing.billing_notice}</span>
              </div>
            )}

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#141210] leading-[1.1]">
              Simple, transparent plans for your records
            </h1>
            <p className="mt-4 text-sm sm:text-base text-stone-600 leading-relaxed">
              Start free with everything you need to track EMIs, vehicles, subscriptions, and important family documents.
            </p>

            {/* Billing Cycle Switch */}
            <div className="mt-7 inline-flex items-center p-1 rounded-2xl bg-white border border-[#E7E5E0] shadow-2xs">
              <button
                type="button"
                onClick={() => setBilling("monthly")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                  billing === "monthly" ? "bg-[#141210] text-white" : "text-stone-600 hover:text-[#141210]"
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling("yearly")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5",
                  billing === "yearly" ? "bg-[#141210] text-white" : "text-stone-600 hover:text-[#141210]"
                )}
              >
                Yearly
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 text-[10px] font-extrabold">
                  Save ~24%
                </span>
              </button>
            </div>
          </div>

          {/* Plans Grid */}
          <div
            className={cn(
              "mt-12 grid gap-5",
              visiblePlans.length === 1
                ? "max-w-md mx-auto grid-cols-1"
                : visiblePlans.length === 2
                ? "max-w-3xl mx-auto grid-cols-1 md:grid-cols-2"
                : "grid-cols-1 md:grid-cols-3"
            )}
          >
            {visiblePlans.map((plan) => {
              const price = billing === "yearly" ? plan.price_yearly : plan.price_monthly;
              const isFree = price <= 0;

              return (
                <div
                  key={plan.id}
                  className={cn(
                    "relative rounded-3xl p-7 flex flex-col border transition-all",
                    plan.highlighted
                      ? "bg-[#141210] text-white border-[#141210] shadow-[0_24px_60px_-20px_rgba(20,18,16,0.35)]"
                      : "bg-white text-[#141210] border-[#E7E5E0] shadow-2xs"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h2 className="text-lg font-black tracking-tight">{plan.name}</h2>
                    {plan.badge && (
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border",
                          plan.highlighted
                            ? "bg-amber-500/20 text-amber-300 border-amber-400/30"
                            : plan.status === "active"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-stone-100 text-stone-600 border-stone-200"
                        )}
                      >
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <p
                    className={cn(
                      "text-xs leading-relaxed min-h-[36px]",
                      plan.highlighted ? "text-stone-300" : "text-stone-500"
                    )}
                  >
                    {plan.tagline}
                  </p>

                  <div className="mt-5 mb-6 flex items-baseline gap-1.5">
                    <span className="text-4xl font-black tracking-tight tabular-nums">
                      {isFree ? "Free" : `${symbol}${price}`}
                    </span>
                    {!isFree && (
                      <span
                        className={cn(
                          "text-xs font-semibold",
                          plan.highlighted ? "text-stone-400" : "text-stone-500"
                        )}
                      >
                        / {billing === "yearly" ? "year" : "month"}
                      </span>
                    )}
                  </div>

                  <Link
                    href={
                      isFree
                        ? isAuthenticated
                          ? "/dashboard"
                          : "/register"
                        : isAuthenticated
                        ? `/account/billing?plan=${encodeURIComponent(plan.id)}&billing=${billing}`
                        : `/register?redirect=${encodeURIComponent(
                            `/account/billing?plan=${plan.id}&billing=${billing}`
                          )}`
                    }
                    className={cn(
                      "w-full h-11 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-all",
                      plan.highlighted
                        ? "bg-[#B45309] hover:bg-[#92400E] text-white"
                        : "bg-[#141210] hover:bg-stone-800 text-white"
                    )}
                  >
                    <span>{plan.cta_label || "Get Started"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <ul className="mt-6 space-y-2.5 flex-1">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs leading-snug">
                        <Check
                          className={cn(
                            "w-4 h-4 shrink-0 mt-0.5",
                            plan.highlighted ? "text-amber-400" : "text-emerald-600"
                          )}
                        />
                        <span className={plan.highlighted ? "text-stone-200" : "text-stone-700"}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <p className="mt-5 text-center text-xs font-medium text-stone-500">
            Deleting completed items frees your slot. Existing records can always be viewed &amp; edited &mdash; never deleted on plan expiry. Shared items from family members and your MyVello plan never count toward your limit.
          </p>

          {/* Feature Comparison Matrix */}
          {visiblePlans.length > 1 && (
            <div className="mt-16">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-black tracking-tight text-[#141210]">
                  Compare Plans
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 mt-1">
                  Exact limits and included features across every plan.
                </p>
              </div>
              <div className="bg-white rounded-3xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-stone-100 bg-[#FAF8F4]/70 text-xs font-black text-[#141210]">
                        <th className="py-4 px-5">Feature / Limit</th>
                        {visiblePlans.map((p) => (
                          <th key={p.id} className="py-4 px-4 text-center whitespace-nowrap">
                            <span className={p.highlighted ? "text-[#B45309]" : ""}>{p.name}</span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-xs">
                      {LIMIT_CATALOG.map((lim) => (
                        <tr key={lim.key}>
                          <td className="py-3 px-5 font-semibold text-stone-700">{lim.label}</td>
                          {visiblePlans.map((p) => {
                            const val = p.limits?.[lim.key];
                            return (
                              <td key={p.id} className="py-3 px-4 text-center font-bold tabular-nums">
                                {typeof val === "number" ? (
                                  <span className={val < 0 ? "text-emerald-700" : "text-[#141210]"}>
                                    {formatQuota(val, lim.unit)}
                                  </span>
                                ) : (
                                  "—"
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                      {ENTITLEMENT_CATALOG.map((ent) => (
                        <tr key={ent.key}>
                          <td className="py-3 px-5 font-semibold text-stone-700">{ent.label}</td>
                          {visiblePlans.map((p) => {
                            const on = Boolean(p.entitlements?.[ent.key]);
                            return (
                              <td key={p.id} className="py-3 px-4 text-center">
                                {on ? (
                                  <span className="inline-flex w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 items-center justify-center text-emerald-700">
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  </span>
                                ) : (
                                  <span className="inline-flex w-5 h-5 rounded-full bg-stone-100 items-center justify-center text-stone-400">
                                    <Minus className="w-3 h-3" />
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Privacy Assurance Strip */}
          <div className="mt-12 rounded-2xl bg-white border border-[#E7E5E0] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-black text-[#141210]">Your records stay strictly private</p>
                <p className="text-xs text-stone-500">
                  No hidden ads, no data selling, and no credit card required to get started.
                </p>
              </div>
            </div>
            <Link
              href="/register"
              className="px-4 h-10 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-[#E7E5E0] text-xs font-bold text-[#141210] inline-flex items-center gap-1.5"
            >
              Create free account <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
