"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  siteConfigService,
  SeoScriptsConfig,
  PricingConfig,
  PricingPlanItem,
  DEFAULT_PRICING_CONFIG,
} from "@/services/siteConfigService";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Code2,
  CreditCard,
  ExternalLink,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const EMPTY_SEO: SeoScriptsConfig = {
  ga4_enabled: false,
  ga4_measurement_id: "",
  gsc_verification_code: "",
  clarity_enabled: false,
  clarity_project_id: "",
  meta_pixel_enabled: false,
  meta_pixel_id: "",
  head_scripts_enabled: false,
  custom_head_scripts: "",
  footer_scripts_enabled: false,
  custom_footer_scripts: "",
  scripts_scope: "public_only",
};

type TabKey = "analytics" | "scripts" | "pricing";

export default function AdminSeoPage() {
  const [tab, setTab] = useState<TabKey>("analytics");
  const [seo, setSeo] = useState<SeoScriptsConfig>(EMPTY_SEO);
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
        if (data.seo) setSeo({ ...EMPTY_SEO, ...data.seo });
        if (data.pricing) setPricing({ ...DEFAULT_PRICING_CONFIG, ...data.pricing });
      })
      .catch((err) => setError(err?.response?.data?.message || "Could not load site configuration."))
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
      const updated = await siteConfigService.adminUpdate({ seo, pricing });
      if (updated.seo) setSeo({ ...EMPTY_SEO, ...updated.seo });
      if (updated.pricing) setPricing({ ...DEFAULT_PRICING_CONFIG, ...updated.pricing });
      setToast("Saved & published live.");
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Failed to save configuration.");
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

  const Toggle = ({
    checked,
    onChange,
    label,
  }: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0",
        checked ? "bg-[#B45309]" : "bg-stone-300"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-5" : "translate-x-0"
        )}
      />
    </button>
  );

  return (
    <AdminShell
      title="SEO, Scripts & Plans"
      subtitle="Owner-only control for analytics, header/footer scripts, and public /pricing plans"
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
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      }
    >
      {/* Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white border border-[#E7E5E0] shadow-2xs overflow-x-auto max-w-full">
        {[
          { key: "analytics" as TabKey, label: "Analytics & Verification", icon: BarChart3 },
          { key: "scripts" as TabKey, label: "Header & Footer Scripts", icon: Code2 },
          { key: "pricing" as TabKey, label: "Pricing & Plans", icon: CreditCard },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer",
                active
                  ? "bg-[#141210] text-white shadow-2xs"
                  : "text-stone-600 hover:bg-[#FAF8F4] hover:text-[#141210]"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-2xl bg-white border border-[#E7E5E0] animate-pulse" />
      ) : (
        <>
          {/* TAB 1: ANALYTICS & VERIFICATION */}
          {tab === "analytics" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Google Analytics 4 */}
              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-[#141210]">Google Analytics 4 (GA4)</h3>
                    <p className="text-[11.5px] text-stone-500 mt-0.5">
                      Track visitors, top pages, countries &amp; conversion funnels.
                    </p>
                  </div>
                  <Toggle
                    checked={seo.ga4_enabled}
                    onChange={(v) => setSeo((s) => ({ ...s, ga4_enabled: v }))}
                    label="Toggle Google Analytics 4"
                  />
                </div>
                <input
                  type="text"
                  value={seo.ga4_measurement_id}
                  onChange={(e) => setSeo((s) => ({ ...s, ga4_measurement_id: e.target.value }))}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-mono font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                />
                <a
                  href="https://analytics.google.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B45309] hover:underline"
                >
                  Open Google Analytics Dashboard <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Google Search Console */}
              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
                <div>
                  <h3 className="text-sm font-black text-[#141210]">Google Search Console</h3>
                  <p className="text-[11.5px] text-stone-500 mt-0.5">
                    Paste only the <code className="bg-stone-100 px-1 rounded">content</code> verification code.
                  </p>
                </div>
                <input
                  type="text"
                  value={seo.gsc_verification_code}
                  onChange={(e) => setSeo((s) => ({ ...s, gsc_verification_code: e.target.value }))}
                  placeholder="e.g. abc123XYZ..."
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-mono font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                />
                <a
                  href="https://search.google.com/search-console"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B45309] hover:underline"
                >
                  Open Search Console <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Microsoft Clarity */}
              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-[#141210]">Microsoft Clarity</h3>
                    <p className="text-[11.5px] text-stone-500 mt-0.5">
                      Free heatmaps &amp; session recordings to optimize landing conversions.
                    </p>
                  </div>
                  <Toggle
                    checked={seo.clarity_enabled}
                    onChange={(v) => setSeo((s) => ({ ...s, clarity_enabled: v }))}
                    label="Toggle Microsoft Clarity"
                  />
                </div>
                <input
                  type="text"
                  value={seo.clarity_project_id}
                  onChange={(e) => setSeo((s) => ({ ...s, clarity_project_id: e.target.value }))}
                  placeholder="Clarity Project ID (e.g. k9x8a2z)"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-mono font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                />
                <a
                  href="https://clarity.microsoft.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B45309] hover:underline"
                >
                  Open Clarity Dashboard <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Meta Pixel */}
              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-[#141210]">Meta Pixel (Optional)</h3>
                    <p className="text-[11.5px] text-stone-500 mt-0.5">
                      Track Instagram / Facebook ad conversions on public pages.
                    </p>
                  </div>
                  <Toggle
                    checked={seo.meta_pixel_enabled}
                    onChange={(v) => setSeo((s) => ({ ...s, meta_pixel_enabled: v }))}
                    label="Toggle Meta Pixel"
                  />
                </div>
                <input
                  type="text"
                  value={seo.meta_pixel_id}
                  onChange={(e) => setSeo((s) => ({ ...s, meta_pixel_id: e.target.value }))}
                  placeholder="Pixel ID (digits only)"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-mono font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                />
              </div>

              {/* Quick SEO Files Card */}
              <div className="lg:col-span-2 bg-[#FAF8F4] rounded-2xl border border-[#E7E5E0] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#141210]">
                  <Sparkles className="w-4 h-4 text-[#B45309]" />
                  <span>Live SEO &amp; GEO Endpoints</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { label: "robots.txt", href: "/robots.txt" },
                    { label: "sitemap.xml", href: "/sitemap.xml" },
                    { label: "llms.txt (AI Search)", href: "/llms.txt" },
                    { label: "/pricing", href: "/pricing" },
                  ].map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E7E5E0] text-[11px] font-bold text-stone-700 hover:border-[#B45309] transition-colors"
                    >
                      {item.label} <ExternalLink className="w-3 h-3 text-stone-400" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CUSTOM HEADER & FOOTER SCRIPTS */}
          {tab === "scripts" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <ShieldAlert className="w-4.5 h-4.5 text-[#B45309] shrink-0 mt-0.5" />
                <div className="text-xs text-[#78350F] leading-relaxed">
                  <strong>Security guarantee:</strong> Custom scripts <strong>never</strong> execute on{" "}
                  <code className="bg-amber-100 px-1 rounded">/admin/*</code> routes. Only paste trusted
                  snippets (analytics, verification tags, or chat widgets).
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-[#141210]">Injection Scope</h3>
                  <p className="text-[11.5px] text-stone-500">
                    Choose where analytics &amp; custom scripts should load.
                  </p>
                </div>
                <div className="inline-flex p-1 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] gap-1">
                  {[
                    { key: "public_only", label: "Public Pages Only (Recommended)" },
                    { key: "all_except_admin", label: "All Pages (Except Admin)" },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        setSeo((s) => ({
                          ...s,
                          scripts_scope: opt.key as "public_only" | "all_except_admin",
                        }))
                      }
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer",
                        seo.scripts_scope === opt.key
                          ? "bg-[#141210] text-white"
                          : "text-stone-600 hover:text-[#141210]"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Header Scripts */}
              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-[#141210]">Custom Header Scripts (&lt;head&gt;)</h3>
                    <p className="text-[11.5px] text-stone-500 mt-0.5">
                      Injected inside <code className="bg-stone-100 px-1 rounded">&lt;head&gt;</code> — ideal for verification tags, Tag Manager, or priority analytics.
                    </p>
                  </div>
                  <Toggle
                    checked={seo.head_scripts_enabled}
                    onChange={(v) => setSeo((s) => ({ ...s, head_scripts_enabled: v }))}
                    label="Toggle custom header scripts"
                  />
                </div>
                <textarea
                  rows={7}
                  value={seo.custom_head_scripts}
                  onChange={(e) => setSeo((s) => ({ ...s, custom_head_scripts: e.target.value }))}
                  placeholder={`<!-- Example: paste <meta> or <script> tags here -->`}
                  spellCheck={false}
                  className="w-full p-3.5 rounded-xl bg-[#141210] text-emerald-300 border border-stone-800 text-xs font-mono leading-relaxed focus:outline-none focus:border-[#B45309]"
                />
              </div>

              {/* Footer Scripts */}
              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-[#141210]">Custom Footer Scripts (before &lt;/body&gt;)</h3>
                    <p className="text-[11.5px] text-stone-500 mt-0.5">
                      Injected at the end of <code className="bg-stone-100 px-1 rounded">&lt;body&gt;</code> — ideal for chat widgets (Tawk.to, Crisp) or non-blocking scripts.
                    </p>
                  </div>
                  <Toggle
                    checked={seo.footer_scripts_enabled}
                    onChange={(v) => setSeo((s) => ({ ...s, footer_scripts_enabled: v }))}
                    label="Toggle custom footer scripts"
                  />
                </div>
                <textarea
                  rows={7}
                  value={seo.custom_footer_scripts}
                  onChange={(e) => setSeo((s) => ({ ...s, custom_footer_scripts: e.target.value }))}
                  placeholder={`<!-- Example: paste chat widget or deferred <script> tags here -->`}
                  spellCheck={false}
                  className="w-full p-3.5 rounded-xl bg-[#141210] text-amber-200 border border-stone-800 text-xs font-mono leading-relaxed focus:outline-none focus:border-[#B45309]"
                />
              </div>
            </div>
          )}

          {/* TAB 3: PRICING & SUBSCRIPTION PLANS */}
          {tab === "pricing" && (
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
                      <select
                        value={plan.status}
                        onChange={(e) =>
                          updatePlan(idx, {
                            status: e.target.value as "active" | "coming_soon" | "hidden",
                          })
                        }
                        className="h-9 px-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210]"
                      >
                        <option value="active">Active</option>
                        <option value="coming_soon">Coming Soon</option>
                        <option value="hidden">Hidden</option>
                      </select>
                      <input
                        type="text"
                        value={plan.cta_label}
                        onChange={(e) => updatePlan(idx, { cta_label: e.target.value })}
                        placeholder="Button text"
                        className="h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210]"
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
        </>
      )}

      {/* Floating Bottom-Right Toast */}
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
