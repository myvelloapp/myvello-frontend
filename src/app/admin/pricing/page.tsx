"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { FancySelect } from "@/components/admin/FancySelect";
import {
  siteConfigService,
  PricingConfig,
  PricingPlanItem,
  DEFAULT_PRICING_CONFIG,
} from "@/services/siteConfigService";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PLAN_STATUS_OPTIONS = [
  { value: "active", label: "Active", dotColor: "bg-emerald-500" },
  { value: "coming_soon", label: "Coming Soon", dotColor: "bg-amber-500" },
  { value: "hidden", label: "Hidden", dotColor: "bg-stone-300" },
];

export default function AdminPricingPage() {
  const [pricing, setPricing] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    siteConfigService
      .adminGet()
      .then((data) => {
        if (data.pricing) setPricing({ ...DEFAULT_PRICING_CONFIG, ...data.pricing });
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
      if (updated.pricing) setPricing({ ...DEFAULT_PRICING_CONFIG, ...updated.pricing });
      setToast("Pricing plans saved & published live.");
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

  const addPlan = () => {
    setPricing((prev) => ({
      ...prev,
      plans: [
        ...prev.plans,
        {
          id: `plan_${Date.now()}`,
          name: "New Plan",
          badge: "Planned",
          tagline: "Describe who this plan is for.",
          price_monthly: 0,
          price_yearly: 0,
          highlighted: false,
          cta_label: "Get Started",
          cta_href: "/register",
          status: "coming_soon",
          features: ["Feature 1", "Feature 2"],
        },
      ],
    }));
  };

  const removePlan = (index: number) => {
    setPricing((prev) => ({
      ...prev,
      plans: prev.plans.filter((_, i) => i !== index),
    }));
  };

  return (
    <AdminShell
      title="Pricing & Plans"
      subtitle="Manage subscription plans displayed on the public /pricing page"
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
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-2xl bg-white border border-[#E7E5E0] animate-pulse" />
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                Top Notice Banner on /pricing
              </label>
              <input
                type="text"
                value={pricing.billing_notice}
                onChange={(e) => setPricing((p) => ({ ...p, billing_notice: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                Display Currency
              </label>
              <div className="flex gap-1.5">
                {(["INR", "USD"] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setPricing((p) => ({ ...p, currency: curr }))}
                    className={cn(
                      "flex-1 h-10 rounded-xl border text-xs font-bold cursor-pointer transition-colors",
                      pricing.currency === curr
                        ? "bg-[#141210] text-white border-[#141210]"
                        : "bg-[#FAF8F4] text-stone-600 border-[#E7E5E0]"
                    )}
                  >
                    {curr === "INR" ? "₹ INR" : "$ USD"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            {pricing.plans.map((plan, idx) => (
              <div
                key={plan.id}
                className={cn(
                  "bg-white rounded-2xl border p-5 shadow-2xs space-y-3",
                  plan.highlighted ? "border-[#B45309] ring-1 ring-amber-500/20" : "border-[#E7E5E0]"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-stone-400">
                    Plan {idx + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={plan.highlighted}
                        onChange={(e) => updatePlan(idx, { highlighted: e.target.checked })}
                        className="accent-[#B45309]"
                      />
                      Popular
                    </label>
                    {pricing.plans.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePlan(idx)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Delete plan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={plan.name}
                    onChange={(e) => updatePlan(idx, { name: e.target.value })}
                    placeholder="Plan name"
                    className="h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210]"
                  />
                  <input
                    type="text"
                    value={plan.badge}
                    onChange={(e) => updatePlan(idx, { badge: e.target.value })}
                    placeholder="Badge (e.g. Popular)"
                    className="h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210]"
                  />
                </div>

                <input
                  type="text"
                  value={plan.tagline}
                  onChange={(e) => updatePlan(idx, { tagline: e.target.value })}
                  placeholder="Short tagline"
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs text-stone-700"
                />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-stone-400">Monthly Price</span>
                    <input
                      type="number"
                      min={0}
                      value={plan.price_monthly}
                      onChange={(e) =>
                        updatePlan(idx, { price_monthly: Number(e.target.value) || 0 })
                      }
                      className="w-full h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210]"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-stone-400">Yearly Price</span>
                    <input
                      type="number"
                      min={0}
                      value={plan.price_yearly}
                      onChange={(e) =>
                        updatePlan(idx, { price_yearly: Number(e.target.value) || 0 })
                      }
                      className="w-full h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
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
                  <input
                    type="text"
                    value={plan.cta_label}
                    onChange={(e) => updatePlan(idx, { cta_label: e.target.value })}
                    placeholder="Button text"
                    className="h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210]"
                  />
                </div>

                <div>
                  <span className="text-[10px] font-bold text-stone-400 block mb-1">
                    Features (one per line)
                  </span>
                  <textarea
                    rows={5}
                    value={plan.features.join("\n")}
                    onChange={(e) =>
                      updatePlan(idx, {
                        features: e.target.value.split("\n"),
                      })
                    }
                    className="w-full p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs text-stone-700 leading-relaxed focus:outline-none focus:border-[#B45309] focus:bg-white"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addPlan}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-white hover:bg-stone-50 border border-dashed border-stone-300 text-xs font-bold text-stone-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Another Plan
          </button>
        </div>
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
