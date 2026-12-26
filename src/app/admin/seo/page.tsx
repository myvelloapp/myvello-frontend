"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { FancySelect } from "@/components/admin/FancySelect";
import {
  siteConfigService,
  SeoScriptsConfig,
  GlobalMetaConfig,
  StaticPagesSeoMap,
  DEFAULT_GLOBAL_META,
  DEFAULT_STATIC_PAGES_SEO,
} from "@/services/siteConfigService";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileText,
  Globe,
  Save,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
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

type TabKey = "global" | "pages" | "analytics" | "scripts";

function FieldLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-2 mb-1.5">
      <label className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
        {label}
      </label>
      {hint && <span className="text-[10.5px] font-medium text-stone-400">{hint}</span>}
    </div>
  );
}

export default function AdminSeoPage() {
  const [tab, setTab] = useState<TabKey>("global");
  const [meta, setMeta] = useState<GlobalMetaConfig>(DEFAULT_GLOBAL_META);
  const [pages, setPages] = useState<StaticPagesSeoMap>(DEFAULT_STATIC_PAGES_SEO);
  const [selectedPageKey, setSelectedPageKey] = useState<string>("home");
  const [seo, setSeo] = useState<SeoScriptsConfig>(EMPTY_SEO);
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
        if (data.meta) setMeta({ ...DEFAULT_GLOBAL_META, ...data.meta });
        if (data.pages) {
          setPages((prev) => ({ ...prev, ...data.pages }));
        }
      })
      .catch((err) => setError(err?.response?.data?.message || "Could not load SEO configuration."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleSave = async (message = "SEO settings saved & published live.") => {
    setSaving(true);
    setError(null);
    try {
      const updated = await siteConfigService.adminUpdate({ seo, meta, pages });
      if (updated.seo) setSeo({ ...EMPTY_SEO, ...updated.seo });
      if (updated.meta) setMeta({ ...DEFAULT_GLOBAL_META, ...updated.meta });
      if (updated.pages) setPages({ ...DEFAULT_STATIC_PAGES_SEO, ...updated.pages });
      setToast(message);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Failed to save SEO settings.");
    } finally {
      setSaving(false);
    }
  };

  const pageOptions = useMemo(
    () =>
      Object.entries(pages).map(([key, p]) => ({
        value: key,
        label: p.label || key,
        hint: p.path,
      })),
    [pages]
  );

  const activePage = pages[selectedPageKey] || DEFAULT_STATIC_PAGES_SEO.home;

  const updateActivePage = (patch: Partial<typeof activePage>) => {
    setPages((prev) => ({
      ...prev,
      [selectedPageKey]: {
        ...(prev[selectedPageKey] || DEFAULT_STATIC_PAGES_SEO.home),
        ...patch,
      },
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
      title="SEO & Scripts"
      subtitle="Database-backed global metadata, per-page SEO, analytics, and custom scripts"
      headerAction={
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || loading}
          className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-[#141210] hover:bg-stone-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Saving..." : "Save All"}</span>
        </button>
      }
    >
      {/* Tabs */}
      <ScrollFadeRow
        className="inline-flex rounded-2xl bg-white border border-[#E7E5E0] shadow-2xs max-w-full overflow-hidden"
        scrollClassName="inline-flex items-center gap-1 p-1"
      >
        {[
          { key: "global" as TabKey, label: "Global SEO", icon: Globe },
          { key: "pages" as TabKey, label: "Static Pages SEO", icon: FileText },
          { key: "analytics" as TabKey, label: "Analytics", icon: BarChart3 },
          { key: "scripts" as TabKey, label: "Header & Footer Scripts", icon: Code2 },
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
      </ScrollFadeRow>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-[#F3EFE8] border border-[#E7E5E0]" />
          ))}
        </div>
      ) : (
        <>
          {/* TAB 1: GLOBAL SEO & ORGANIZATION */}
          {tab === "global" && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <div className="xl:col-span-2 space-y-4">
                {/* Identity & Meta */}
                <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-4">
                  <h2 className="text-xs font-black uppercase tracking-wider text-stone-500">
                    Site Identity &amp; Search Meta
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <FieldLabel label="Site Title" />
                      <input
                        type="text"
                        value={meta.site_title}
                        onChange={(e) => setMeta((m) => ({ ...m, site_title: e.target.value }))}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                      />
                    </div>
                    <div>
                      <FieldLabel label="Site Tagline" />
                      <input
                        type="text"
                        value={meta.site_tagline}
                        onChange={(e) => setMeta((m) => ({ ...m, site_tagline: e.target.value }))}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <FieldLabel label="Meta Title" hint={`${meta.meta_title.length} / 60 chars`} />
                    <input
                      type="text"
                      value={meta.meta_title}
                      onChange={(e) => setMeta((m) => ({ ...m, meta_title: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                    />
                  </div>

                  <div>
                    <FieldLabel
                      label="Meta Description"
                      hint={`${meta.meta_description.length} / 160 chars`}
                    />
                    <textarea
                      rows={3}
                      value={meta.meta_description}
                      onChange={(e) => setMeta((m) => ({ ...m, meta_description: e.target.value }))}
                      className="w-full p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-medium text-[#141210] leading-relaxed focus:outline-none focus:border-[#B45309] focus:bg-white"
                    />
                  </div>

                  <div>
                    <FieldLabel label="Canonical URL" />
                    <input
                      type="url"
                      value={meta.canonical_url}
                      onChange={(e) => setMeta((m) => ({ ...m, canonical_url: e.target.value }))}
                      placeholder="https://myvello.app"
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-mono font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                    />
                  </div>
                </div>

                {/* Open Graph */}
                <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-4">
                  <h2 className="text-xs font-black uppercase tracking-wider text-stone-500">
                    Open Graph (WhatsApp / LinkedIn / Social Share)
                  </h2>
                  <div>
                    <FieldLabel label="OG Title" />
                    <input
                      type="text"
                      value={meta.og_title}
                      onChange={(e) => setMeta((m) => ({ ...m, og_title: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                    />
                  </div>
                  <div>
                    <FieldLabel label="OG Description" />
                    <textarea
                      rows={3}
                      value={meta.og_description}
                      onChange={(e) => setMeta((m) => ({ ...m, og_description: e.target.value }))}
                      className="w-full p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-medium text-[#141210] leading-relaxed focus:outline-none focus:border-[#B45309] focus:bg-white"
                    />
                  </div>
                  <div>
                    <FieldLabel label="OG Image URL" hint="1200 × 630 px recommended" />
                    <input
                      type="url"
                      value={meta.og_image_url}
                      onChange={(e) => setMeta((m) => ({ ...m, og_image_url: e.target.value }))}
                      placeholder="https://myvello.app/images/og.png"
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-mono font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                    />
                  </div>
                </div>

                {/* Organization Info */}
                <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-4">
                  <h2 className="text-xs font-black uppercase tracking-wider text-stone-500">
                    Organization &amp; Schema Details (JSON-LD)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <FieldLabel label="Organization Name" />
                      <input
                        type="text"
                        value={meta.organization_name}
                        onChange={(e) =>
                          setMeta((m) => ({ ...m, organization_name: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                      />
                    </div>
                    <div>
                      <FieldLabel label="Business Type" />
                      <input
                        type="text"
                        value={meta.business_type}
                        onChange={(e) => setMeta((m) => ({ ...m, business_type: e.target.value }))}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                      />
                    </div>
                    <div>
                      <FieldLabel label="Contact Email" />
                      <input
                        type="email"
                        value={meta.contact_email}
                        onChange={(e) => setMeta((m) => ({ ...m, contact_email: e.target.value }))}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                      />
                    </div>
                    <div>
                      <FieldLabel label="Contact Phone" hint="Optional" />
                      <input
                        type="text"
                        value={meta.contact_phone}
                        onChange={(e) => setMeta((m) => ({ ...m, contact_phone: e.target.value }))}
                        placeholder="+91-XXXXXXXXXX"
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Preview & Endpoints */}
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
                  <p className="text-[11px] font-black uppercase tracking-wider text-stone-500">
                    Google Search Preview
                  </p>
                  <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-1">
                    <p className="text-[11px] text-emerald-700 truncate">
                      {meta.canonical_url || "https://myvello.app"}
                    </p>
                    <p className="text-sm font-semibold text-[#1a0dab] leading-snug line-clamp-2">
                      {meta.meta_title || meta.site_title}
                    </p>
                    <p className="text-xs text-stone-600 leading-relaxed line-clamp-3">
                      {meta.meta_description}
                    </p>
                  </div>
                </div>

                {meta.og_image_url && (
                  <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs space-y-2.5">
                    <p className="text-[11px] font-black uppercase tracking-wider text-stone-500">
                      Social Share Card Preview
                    </p>
                    <div className="rounded-xl border border-stone-200 overflow-hidden bg-[#FAF8F4]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={meta.og_image_url}
                        alt="OG preview"
                        className="w-full h-36 object-cover"
                      />
                      <div className="p-3">
                        <p className="text-[10px] uppercase font-bold text-stone-400">
                          myvello.app
                        </p>
                        <p className="text-xs font-extrabold text-[#141210] line-clamp-1 mt-0.5">
                          {meta.og_title}
                        </p>
                        <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5">
                          {meta.og_description}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-[#FAF8F4] rounded-2xl border border-[#E7E5E0] p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#141210]">
                    <Sparkles className="w-4 h-4 text-[#B45309]" />
                    <span>Live SEO &amp; GEO Files</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: "robots.txt", href: "/robots.txt" },
                      { label: "sitemap.xml", href: "/sitemap.xml" },
                      { label: "llms.txt", href: "/llms.txt" },
                    ].map((item) => (
                      <a
                        key={item.href}
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E7E5E0] text-[11px] font-bold text-stone-700 hover:border-[#B45309]"
                      >
                        {item.label} <ExternalLink className="w-3 h-3 text-stone-400" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: STATIC PAGES SEO */}
          {tab === "pages" && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <div className="xl:col-span-2 bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-black text-[#141210]">Static Pages SEO</h2>
                    <p className="text-[11.5px] text-stone-500">
                      Customize Meta &amp; Open Graph tags individually for each public page.
                    </p>
                  </div>
                  <FancySelect
                    value={selectedPageKey}
                    onChange={setSelectedPageKey}
                    options={pageOptions}
                    icon={<FileText className="w-3.5 h-3.5" />}
                  />
                </div>

                <div>
                  <FieldLabel
                    label="Meta Title"
                    hint={`${(activePage.meta_title || "").length} / 60 chars`}
                  />
                  <input
                    type="text"
                    value={activePage.meta_title}
                    onChange={(e) => updateActivePage({ meta_title: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                  />
                </div>

                <div>
                  <FieldLabel
                    label="Meta Description"
                    hint={`${(activePage.meta_description || "").length} / 160 chars`}
                  />
                  <textarea
                    rows={3}
                    value={activePage.meta_description}
                    onChange={(e) => updateActivePage({ meta_description: e.target.value })}
                    className="w-full p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-medium text-[#141210] leading-relaxed focus:outline-none focus:border-[#B45309] focus:bg-white"
                  />
                </div>

                <div>
                  <FieldLabel label="OG Title" />
                  <input
                    type="text"
                    value={activePage.og_title}
                    onChange={(e) => updateActivePage({ og_title: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                  />
                </div>

                <div>
                  <FieldLabel label="OG Description" />
                  <textarea
                    rows={3}
                    value={activePage.og_description}
                    onChange={(e) => updateActivePage({ og_description: e.target.value })}
                    className="w-full p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-medium text-[#141210] leading-relaxed focus:outline-none focus:border-[#B45309] focus:bg-white"
                  />
                </div>

                <div>
                  <FieldLabel label="OG Image URL" hint="Leave default or paste custom URL" />
                  <input
                    type="url"
                    value={activePage.og_image_url}
                    onChange={(e) => updateActivePage({ og_image_url: e.target.value })}
                    placeholder="https://myvello.app/images/og.png"
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-mono font-semibold text-[#141210] focus:outline-none focus:border-[#B45309] focus:bg-white"
                  />
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave(`Saved SEO for ${activePage.label}.`)}
                    className="w-full sm:w-auto px-5 h-10 rounded-xl bg-[#141210] hover:bg-stone-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? "Saving..." : "Save Page SEO"}</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3 h-fit">
                <p className="text-[11px] font-black uppercase tracking-wider text-stone-500">
                  Preview: {activePage.label}
                </p>
                <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-1">
                  <p className="text-[11px] text-emerald-700 truncate">
                    {(meta.canonical_url || "https://myvello.app").replace(/\/$/, "")}
                    {activePage.path === "/" ? "" : activePage.path}
                  </p>
                  <p className="text-sm font-semibold text-[#1a0dab] leading-snug line-clamp-2">
                    {activePage.meta_title}
                  </p>
                  <p className="text-xs text-stone-600 leading-relaxed line-clamp-3">
                    {activePage.meta_description}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ANALYTICS & VERIFICATION */}
          {tab === "analytics" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
                  Open Google Analytics <ExternalLink className="w-3 h-3" />
                </a>
              </div>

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
                  placeholder="Clarity Project ID"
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
            </div>
          )}

          {/* TAB 4: HEADER & FOOTER SCRIPTS */}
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
