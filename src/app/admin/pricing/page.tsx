"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { PlanBadge, normalizePlanId } from "@/components/admin/PlanBadge";
import { FancySelect } from "@/components/admin/FancySelect";
import {
  siteConfigService,
  PricingConfig,
  PricingPlanItem,
  PlanLimits,
  PlanEntitlements,
  LIMIT_CATALOG,
  ENTITLEMENT_CATALOG,
  DEFAULT_PRICING_CONFIG,
} from "@/services/siteConfigService";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Infinity as InfinityIcon,
  Layers,
  Minus,
  Plus,
  Save,
  Sliders,
  Sparkles,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PLAN_STATUS_OPTIONS = [
  { value: "active", label: "Active", dotColor: "bg-emerald-500" },
  { value: "coming_soon", label: "Coming Soon", dotColor: "bg-amber-500" },
  { value: "hidden", label: "Hidden", dotColor: "bg-stone-300" },
];

const DEFAULT_LIMITS: PlanLimits = {
  emis: 5,
  vehicles: 5,
  subscriptions: 5,
  documents: 5,
  family_members: 1,
  ai_scans_per_month: 3,
  storage_mb: 25,
};

const DEFAULT_ENTITLEMENTS: PlanEntitlements = {
  ai_ocr_scan: false,
  email_push_reminders: true,
  social_auth: true,
  family_sharing: false,
  shared_calendar: false,
  family_outflow: false,
  priority_support: false,
};

type PlanCardTab = "details" | "limits" | "highlights";

function formatLimitDisplay(val: number, unit?: string): string {
  if (val < 0) return "Unlimited";
  if (unit === "MB" && val >= 1024) return `${(val / 1024).toFixed(val % 1024 === 0 ? 0 : 1)} GB`;
  return unit ? `${val} ${unit}` : String(val);
}

function normalizePlan(plan: PricingPlanItem): PricingPlanItem {
  return {
    ...plan,
    limits: { ...DEFAULT_LIMITS, ...(plan.limits || {}) },
    entitlements: { ...DEFAULT_ENTITLEMENTS, ...(plan.entitlements || {}) },
    features: Array.isArray(plan.features) ? plan.features : [],
  };
}

export default function AdminPricingPage() {
  const [pricing, setPricing] = useState<PricingConfig>({
    ...DEFAULT_PRICING_CONFIG,
    plans: DEFAULT_PRICING_CONFIG.plans.map(normalizePlan),
  });
  const [activeTabByPlan, setActiveTabByPlan] = useState<Record<string, PlanCardTab>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    siteConfigService
      .adminGet()
      .then((data) => {
        if (data.pricing) {
          setPricing({
            ...DEFAULT_PRICING_CONFIG,
            ...data.pricing,
            plans: (data.pricing.plans || DEFAULT_PRICING_CONFIG.plans).map(normalizePlan),
          });
        }
      })
      .catch((err) => setError(err?.response?.data?.message || "Could not load pricing plans."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await siteConfigService.adminUpdate({ pricing });
      if (updated.pricing) {
        setPricing({
          ...DEFAULT_PRICING_CONFIG,
          ...updated.pricing,
          plans: (updated.pricing.plans || []).map(normalizePlan),
        });
      }
      setToast("Plans, limits & features saved live.");
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Failed to save pricing plans.");
    } finally {
      setSaving(false);
    }
  };

  const updatePlan = (index: number, patch: Partial<PricingPlanItem>) => {
    setPricing((prev) => ({
      ...prev,
      plans: prev.plans.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    }));
  };

  const updateLimit = (index: number, key: keyof PlanLimits, value: number) => {
    setPricing((prev) => ({
      ...prev,
      plans: prev.plans.map((p, i) =>
        i === index ? { ...p, limits: { ...DEFAULT_LIMITS, ...(p.limits || {}), [key]: value } } : p
      ),
    }));
  };

  const toggleEntitlement = (index: number, key: keyof PlanEntitlements) => {
    setPricing((prev) => ({
      ...prev,
      plans: prev.plans.map((p, i) => {
        if (i !== index) return p;
        const current = { ...DEFAULT_ENTITLEMENTS, ...(p.entitlements || {}) };
        return { ...p, entitlements: { ...current, [key]: !current[key] } };
      }),
    }));
  };

  const addHighlight = (index: number) => {
    setPricing((prev) => ({
      ...prev,
      plans: prev.plans.map((p, i) =>
        i === index ? { ...p, features: [...p.features, ""] } : p
      ),
    }));
  };

  const updateHighlight = (planIndex: number, featIndex: number, value: string) => {
    setPricing((prev) => ({
      ...prev,
      plans: prev.plans.map((p, i) =>
        i === planIndex
          ? { ...p, features: p.features.map((f, fi) => (fi === featIndex ? value : f)) }
          : p
      ),
    }));
  };

  const removeHighlight = (planIndex: number, featIndex: number) => {
    setPricing((prev) => ({
      ...prev,
      plans: prev.plans.map((p, i) =>
        i === planIndex ? { ...p, features: p.features.filter((_, fi) => fi !== featIndex) } : p
      ),
    }));
  };

  const addPlan = () => {
    const id = `plan_${Date.now()}`;
    setPricing((prev) => ({
      ...prev,
      plans: [
        ...prev.plans,
        normalizePlan({
          id,
          name: "New Plan",
          badge: "Planned",
          tagline: "Describe who this plan is for.",
          price_monthly: 0,
          price_yearly: 0,
          highlighted: false,
          cta_label: "Get Started",
          cta_href: "/register",
          status: "coming_soon",
          features: ["Custom feature highlight"],
        }),
      ],
    }));
    setActiveTabByPlan((prev) => ({ ...prev, [id]: "details" }));
  };

  const removePlan = (index: number) => {
    setPricing((prev) => ({
      ...prev,
      plans: prev.plans.filter((_, i) => i !== index),
    }));
  };

  const summary = useMemo(() => {
    const active = pricing.plans.filter((p) => p.status === "active").length;
    const comingSoon = pricing.plans.filter((p) => p.status === "coming_soon").length;
    return { total: pricing.plans.length, active, comingSoon };
  }, [pricing.plans]);

  const symbol = pricing.currency === "USD" ? "$" : "₹";

  return (
    <AdminShell
      title="Pricing & Plans"
      subtitle="Structured plan quotas, clickable feature entitlements & live /pricing comparison"
      headerAction={
        <div className="flex items-center gap-2">
          <Link
            href="/pricing"
            target="_blank"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E0] text-xs font-bold text-[#141210]"
          >
            <span>View /pricing</span>
            <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
          </Link>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-[#141210] hover:bg-stone-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save Plans"}</span>
          </button>
        </div>
      }
    >
      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Total Plans</p>
          <p className="text-2xl font-black text-[#141210] mt-1 tabular-nums">{summary.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Active Now</p>
          <p className="text-2xl font-black text-emerald-700 mt-1 tabular-nums">{summary.active}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Planned / Soon</p>
          <p className="text-2xl font-black text-[#B45309] mt-1 tabular-nums">{summary.comingSoon}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs flex items-center justify-between gap-2">
          <div>
            <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Currency</p>
            <p className="text-xl font-black text-[#141210] mt-1">{symbol} {pricing.currency}</p>
          </div>
          <div className="flex gap-1">
            {(["INR", "USD"] as const).map((curr) => (
              <button
                key={curr}
                type="button"
                onClick={() => setPricing((p) => ({ ...p, currency: curr }))}
                className={cn(
                  "px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors",
                  pricing.currency === curr
                    ? "bg-[#141210] text-white border-[#141210]"
                    : "bg-[#FAF8F4] text-stone-600 border-[#E7E5E0]"
                )}
              >
                {curr}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top Notice Banner Editor */}
      <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500 shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
          Banner
        </span>
        <input
          type="text"
          value={pricing.billing_notice}
          onChange={(e) => setPricing((p) => ({ ...p, billing_notice: e.target.value }))}
          placeholder="Top notice banner on /pricing"
          className="flex-1 h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
        />
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-[#F3EFE8] border border-[#E7E5E0]" />
          ))}
        </div>
      ) : (
        <>
          {/* Plan Cards Builder */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            {pricing.plans.map((plan, idx) => {
              const cardTab: PlanCardTab = activeTabByPlan[plan.id] || "limits";
              const limits = { ...DEFAULT_LIMITS, ...(plan.limits || {}) };
              const ents = { ...DEFAULT_ENTITLEMENTS, ...(plan.entitlements || {}) };
              const monthlyTotalYear = plan.price_monthly * 12;
              const savePct =
                monthlyTotalYear > 0 && plan.price_yearly < monthlyTotalYear
                  ? Math.round(((monthlyTotalYear - plan.price_yearly) / monthlyTotalYear) * 100)
                  : 0;

              const tier = normalizePlanId(plan.id);
              const isUltra = tier === "ultra";
              const isPro = tier === "pro";

              return (
                <div
                  key={plan.id}
                  className={cn(
                    "bg-white rounded-2xl border shadow-2xs flex flex-col overflow-hidden",
                    plan.highlighted
                      ? "border-[#B45309] ring-1 ring-amber-500/20"
                      : isUltra
                      ? "border-[#141210]/25"
                      : "border-[#E7E5E0]"
                  )}
                >
                  {/* Card Header */}
                  <div
                    className={cn(
                      "px-5 py-4 border-b flex items-center justify-between gap-2",
                      isUltra
                        ? "bg-[#141210] border-[#292524]"
                        : isPro || plan.highlighted
                        ? "bg-amber-50/70 border-amber-200/70"
                        : "bg-[#FAF8F4]/70 border-stone-100"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3
                          className={cn(
                            "text-sm font-black truncate",
                            isUltra ? "text-white" : "text-[#141210]"
                          )}
                        >
                          {plan.name}
                        </h3>
                        <PlanBadge
                          planId={plan.id}
                          className={isUltra ? "border-amber-400/35 bg-white/10 text-amber-300" : undefined}
                        />
                        {plan.highlighted && (
                          <span className="px-2 py-0.5 rounded-full bg-[#B45309] text-white text-[9.5px] font-extrabold uppercase tracking-wider">
                            Popular
                          </span>
                        )}
                      </div>
                      <p
                        className={cn(
                          "text-[11px] font-bold mt-1 tabular-nums",
                          isUltra ? "text-stone-300" : "text-stone-500"
                        )}
                      >
                        {plan.price_monthly <= 0 ? "Free" : `${symbol}${plan.price_monthly}/mo · ${symbol}${plan.price_yearly}/yr`}
                        {savePct > 0 && (
                          <span className={cn("ml-1.5", isUltra ? "text-emerald-400" : "text-emerald-700")}>
                            Save {savePct}%
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updatePlan(idx, { highlighted: !plan.highlighted })}
                        className={cn(
                          "px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors",
                          plan.highlighted
                            ? isUltra
                              ? "bg-amber-400 text-[#141210] border-amber-400"
                              : "bg-[#141210] text-white border-[#141210]"
                            : isUltra
                            ? "bg-white/10 text-stone-300 border-white/15 hover:text-white"
                            : "bg-white text-stone-500 border-[#E7E5E0] hover:text-[#141210]"
                        )}
                        title="Highlight as Popular"
                      >
                        ★
                      </button>
                      {pricing.plans.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removePlan(idx)}
                          className={cn(
                            "p-1.5 rounded-lg cursor-pointer",
                            isUltra ? "text-rose-400 hover:bg-white/10" : "text-rose-500 hover:bg-rose-50"
                          )}
                          title="Delete plan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inner Card Tabs */}
                  <div className="px-4 pt-3 flex items-center gap-1 border-b border-stone-100 pb-2.5">
                    {[
                      { key: "limits" as PlanCardTab, label: "Limits & Features", icon: Sliders },
                      { key: "details" as PlanCardTab, label: "Details", icon: Layers },
                      { key: "highlights" as PlanCardTab, label: "Highlights", icon: Sparkles },
                    ].map((t) => {
                      const Icon = t.icon;
                      const active = cardTab === t.key;
                      return (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => setActiveTabByPlan((prev) => ({ ...prev, [plan.id]: t.key }))}
                          className={cn(
                            "flex-1 h-8 px-2 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                            active
                              ? "bg-[#141210] text-white"
                              : "text-stone-500 hover:bg-[#FAF8F4] hover:text-[#141210]"
                          )}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          <span className="truncate">{t.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex-1 space-y-4">
                    {/* TAB: DETAILS */}
                    {cardTab === "details" && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-400">Plan Name</span>
                            <input
                              type="text"
                              value={plan.name}
                              onChange={(e) => updatePlan(idx, { name: e.target.value })}
                              className="w-full h-9 px-3 mt-1 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210]"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-400">Badge</span>
                            <input
                              type="text"
                              value={plan.badge}
                              onChange={(e) => updatePlan(idx, { badge: e.target.value })}
                              className="w-full h-9 px-3 mt-1 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210]"
                            />
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] font-bold uppercase text-stone-400">Tagline</span>
                          <input
                            type="text"
                            value={plan.tagline}
                            onChange={(e) => updatePlan(idx, { tagline: e.target.value })}
                            className="w-full h-9 px-3 mt-1 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs text-stone-700"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-400">Monthly ({symbol})</span>
                            <input
                              type="number"
                              min={0}
                              value={plan.price_monthly}
                              onChange={(e) =>
                                updatePlan(idx, { price_monthly: Number(e.target.value) || 0 })
                              }
                              className="w-full h-9 px-3 mt-1 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210] tabular-nums"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-400">Yearly ({symbol})</span>
                            <input
                              type="number"
                              min={0}
                              value={plan.price_yearly}
                              onChange={(e) =>
                                updatePlan(idx, { price_yearly: Number(e.target.value) || 0 })
                              }
                              className="w-full h-9 px-3 mt-1 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210] tabular-nums"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-400 block mb-1">Status</span>
                            <FancySelect
                              value={plan.status}
                              onChange={(val) =>
                                updatePlan(idx, {
                                  status: val as "active" | "coming_soon" | "hidden",
                                })
                              }
                              options={PLAN_STATUS_OPTIONS}
                              menuAlign="left"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-stone-400">CTA Label</span>
                            <input
                              type="text"
                              value={plan.cta_label}
                              onChange={(e) => updatePlan(idx, { cta_label: e.target.value })}
                              className="w-full h-10 px-3 mt-1 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210]"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB: LIMITS & CLICKABLE FEATURES */}
                    {cardTab === "limits" && (
                      <div className="space-y-4">
                        {/* Numeric Quotas */}
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-wider text-stone-400 mb-2">
                            Module Quotas
                          </p>
                          <div className="rounded-xl border border-[#E7E5E0] divide-y divide-stone-100 overflow-hidden">
                            {LIMIT_CATALOG.map((lim) => {
                              const currentVal = limits[lim.key];
                              const isUnlimited = currentVal < 0;
                              return (
                                <div
                                  key={lim.key}
                                  className="px-3 py-2 flex items-center justify-between gap-2 bg-white hover:bg-[#FAF8F4]/70 transition-colors"
                                >
                                  <span className="text-[11.5px] font-bold text-[#141210] truncate">
                                    {lim.label}
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {!isUnlimited ? (
                                      <input
                                        type="number"
                                        min={0}
                                        value={currentVal}
                                        onChange={(e) =>
                                          updateLimit(idx, lim.key, Math.max(0, Number(e.target.value) || 0))
                                        }
                                        className="w-16 h-7 px-2 rounded-lg bg-[#FAF8F4] border border-[#E7E5E0] text-[11px] font-extrabold text-center text-[#141210] tabular-nums focus:outline-none focus:border-[#B45309]"
                                      />
                                    ) : (
                                      <span className="px-2 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-extrabold inline-flex items-center gap-1">
                                        <InfinityIcon className="w-3 h-3" /> Unlimited
                                      </span>
                                    )}
                                    {lim.unlimitedAllowed && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateLimit(idx, lim.key, isUnlimited ? 5 : -1)
                                        }
                                        title={isUnlimited ? "Set numeric limit" : "Set Unlimited"}
                                        className={cn(
                                          "w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer transition-colors",
                                          isUnlimited
                                            ? "bg-[#141210] text-white border-[#141210]"
                                            : "bg-white text-stone-400 border-[#E7E5E0] hover:text-[#141210]"
                                        )}
                                      >
                                        <InfinityIcon className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    {lim.unit && !isUnlimited && (
                                      <span className="text-[10px] font-bold text-stone-400">{lim.unit}</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Clickable Feature Toggles */}
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-wider text-stone-400 mb-2">
                            Included Features (Click to Toggle)
                          </p>
                          <div className="space-y-1.5">
                            {ENTITLEMENT_CATALOG.map((ent) => {
                              const enabled = Boolean(ents[ent.key]);
                              return (
                                <button
                                  key={ent.key}
                                  type="button"
                                  onClick={() => toggleEntitlement(idx, ent.key)}
                                  className={cn(
                                    "w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left transition-all cursor-pointer",
                                    enabled
                                      ? "bg-emerald-50/70 border-emerald-200/90 text-[#141210]"
                                      : "bg-[#FAF8F4]/70 border-[#E7E5E0] text-stone-500 hover:border-stone-300"
                                  )}
                                >
                                  <div className="min-w-0">
                                    <p className="text-[11.5px] font-bold leading-tight truncate">
                                      {ent.label}
                                    </p>
                                    <p className="text-[10px] text-stone-400 truncate mt-0.5">
                                      {ent.desc}
                                    </p>
                                  </div>
                                  <span
                                    className={cn(
                                      "w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors",
                                      enabled
                                        ? "bg-emerald-600 border-emerald-600 text-white"
                                        : "bg-white border-stone-300 text-transparent"
                                    )}
                                  >
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB: CUSTOM CARD HIGHLIGHTS */}
                    {cardTab === "highlights" && (
                      <div className="space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-wider text-stone-400">
                          Card Bullet Highlights (Shown on /pricing)
                        </p>
                        {plan.features.map((feat, fi) => (
                          <div key={fi} className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={feat}
                              onChange={(e) => updateHighlight(idx, fi, e.target.value)}
                              placeholder="e.g. Up to 5 EMI & loan records"
                              className="flex-1 h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-medium text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => removeHighlight(idx, fi)}
                              className="w-8 h-8 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addHighlight(idx)}
                          className="w-full h-9 rounded-xl border border-dashed border-stone-300 text-xs font-bold text-stone-600 hover:text-[#141210] hover:border-stone-400 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Bullet
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addPlan}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-white hover:bg-stone-50 border border-dashed border-stone-300 text-xs font-bold text-stone-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Another Plan
          </button>

          {/* Live Side-by-Side Comparison Matrix */}
          <div className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-stone-100 bg-[#FAF8F4]/70">
              <h2 className="text-xs font-black uppercase tracking-wider text-stone-600">
                Live Comparison Matrix Preview
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-100 text-[11px] font-black uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-5">Limit / Feature</th>
                    {pricing.plans.map((p) => (
                      <th key={p.id} className="py-3 px-4 text-center whitespace-nowrap">
                        <span className={p.highlighted ? "text-[#B45309]" : "text-[#141210]"}>
                          {p.name}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs">
                  {LIMIT_CATALOG.map((lim) => (
                    <tr key={lim.key} className="hover:bg-[#FAF8F4]/50">
                      <td className="py-2.5 px-5 font-semibold text-stone-700">{lim.label}</td>
                      {pricing.plans.map((p) => {
                        const val = p.limits?.[lim.key] ?? DEFAULT_LIMITS[lim.key];
                        return (
                          <td key={p.id} className="py-2.5 px-4 text-center font-bold tabular-nums">
                            <span className={val < 0 ? "text-emerald-700" : "text-[#141210]"}>
                              {formatLimitDisplay(val, lim.unit)}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {ENTITLEMENT_CATALOG.map((ent) => (
                    <tr key={ent.key} className="hover:bg-[#FAF8F4]/50">
                      <td className="py-2.5 px-5 font-semibold text-stone-700">{ent.label}</td>
                      {pricing.plans.map((p) => {
                        const on = Boolean(p.entitlements?.[ent.key] ?? DEFAULT_ENTITLEMENTS[ent.key]);
                        return (
                          <td key={p.id} className="py-2.5 px-4 text-center">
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
        </>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#141210] text-white border border-stone-800 shadow-[0_12px_32px_-8px_rgba(20,18,16,0.35)] text-xs font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </AdminShell>
  );
}
