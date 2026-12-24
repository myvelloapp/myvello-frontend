"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminService, AdminHealthData } from "@/services/adminService";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  HardDrive,
  RefreshCw,
  Search,
  Server,
  Sparkles,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function StatusBadge({
  ok,
  okLabel = "Connected",
  badLabel = "Not Set",
}: {
  ok: boolean;
  okLabel?: string;
  badLabel?: string;
}) {
  return ok ? (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10.5px] font-bold">
      <CheckCircle2 className="w-3 h-3" />
      {okLabel}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-500 border border-stone-200 text-[10.5px] font-bold">
      <XCircle className="w-3 h-3" />
      {badLabel}
    </span>
  );
}

export default function AdminHealthPage() {
  const [data, setData] = useState<AdminHealthData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    setError(null);
    adminService
      .getHealth()
      .then(setData)
      .catch((err) => setError(err?.response?.data?.message || "Could not load system health."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const cseLimit = data?.integrations.google_cse_daily_limit || 95;
  const cseUsed = data?.integrations.google_cse_used_today || 0;
  const cseRemaining =
    data?.integrations.google_cse_remaining_today ?? Math.max(0, cseLimit - cseUsed);
  const csePct = Math.min(100, Math.round((cseUsed / Math.max(1, cseLimit)) * 100));

  const serperBalance = data?.integrations.serper_balance ?? null;
  const serperDashboardUrl = data?.integrations.serper_dashboard_url || "https://serper.dev/dashboard";

  const diskTotal = data?.storage.disk_total_bytes ?? null;
  const diskUsed = data?.storage.disk_used_bytes ?? 0;
  const diskFree = data?.storage.disk_free_bytes ?? (diskTotal ? Math.max(0, diskTotal - diskUsed) : null);
  const diskPct = diskTotal && diskTotal > 0 ? Math.min(100, Math.round((diskUsed / diskTotal) * 100)) : 0;

  return (
    <AdminShell
      title="System Health"
      subtitle="Live AI billing estimates, image search quotas, WhatsApp OTP telemetry, full API audit & disk storage."
      headerAction={
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E0] text-xs font-bold text-[#141210] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      }
    >
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white border border-[#E7E5E0] animate-pulse" />
          ))}
        </div>
      )}

      {data && (
        <div className="space-y-4">
          {/* 1. Executive Glance KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-amber-200/90 p-4 shadow-2xs">
              <p className="text-[10.5px] font-bold text-[#92400E] uppercase tracking-wider">
                Gemini Est. (Month)
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#141210] mt-1 tabular-nums">
                ${(data.integrations.gemini_est_cost_usd ?? 0).toFixed(4)}
              </p>
              <p className="text-[11px] text-stone-500 font-medium mt-0.5 tabular-nums">
                ≈ ₹{(data.integrations.gemini_est_cost_inr ?? 0).toFixed(2)} · {data.integrations.gemini_calls_today ?? 0} today
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
              <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                1. Google CSE Left
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#4285F4] mt-1 tabular-nums">
                {cseRemaining}
                <span className="text-xs font-bold text-stone-400"> / {cseLimit}</span>
              </p>
              <p className="text-[11px] text-stone-500 font-medium mt-0.5">
                {data.integrations.google_cse_configured ? "Primary · resets daily" : "Not configured"}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
              <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                2. Serper.dev Left
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#141210] mt-1 tabular-nums">
                {serperBalance !== null ? serperBalance.toLocaleString("en-IN") : "—"}
              </p>
              <p className="text-[11px] text-stone-500 font-medium mt-0.5 tabular-nums">
                Fallback · {data.integrations.serper_used_today ?? 0} today
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
              <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                Server Disk Free
              </p>
              <p className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1 tabular-nums">
                {diskFree !== null ? formatBytes(diskFree) : formatBytes(data.storage.app_total_bytes ?? 0)}
              </p>
              <p className="text-[11px] text-stone-500 font-medium mt-0.5 tabular-nums">
                {diskTotal ? `${diskPct}% used of ${formatBytes(diskTotal)}` : "MyVello app total"}
              </p>
            </div>
          </div>

          {/* 2. Highlighted Gemini Vision API Detailed Telemetry & Billing */}
          <div className="bg-white rounded-2xl border border-amber-200/90 p-5 shadow-2xs ring-1 ring-amber-500/10 space-y-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#141210] text-amber-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-black text-[#141210]">Gemini Vision API</h2>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[#92400E] font-mono text-[10px] font-bold">
                      {data.integrations.gemini_model || "gemini-3.5-flash-lite"}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-stone-500 font-medium">
                    OCR / Smart Document, Receipt, EMI &amp; Vehicle parsing telemetry
                  </p>
                </div>
              </div>
              <StatusBadge ok={data.integrations.gemini_configured} okLabel="Connected" badLabel="Missing Key" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Calls Today</p>
                <p className="text-xl font-black text-[#141210] mt-0.5 tabular-nums">
                  {data.integrations.gemini_calls_today ?? 0}
                </p>
                <p className="text-[10px] text-stone-400">{data.integrations.gemini_calls_month ?? 0} this month</p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Tokens Today</p>
                <p className="text-xl font-black text-[#B45309] mt-0.5 tabular-nums">
                  {(data.integrations.gemini_tokens_today ?? 0).toLocaleString("en-IN")}
                </p>
                <p className="text-[10px] text-stone-400">Input + output</p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Month Tokens</p>
                <p className="text-xl font-black text-stone-800 mt-0.5 tabular-nums">
                  {(data.integrations.gemini_tokens_month ?? 0).toLocaleString("en-IN")}
                </p>
                <p className="text-[10px] text-stone-400">
                  In {(data.integrations.gemini_input_tokens_month ?? 0).toLocaleString("en-IN")} / Out{" "}
                  {(data.integrations.gemini_output_tokens_month ?? 0).toLocaleString("en-IN")}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                <p className="text-[10.5px] font-bold text-[#92400E] uppercase tracking-wider">Est. Cost (Month)</p>
                <p className="text-xl font-black text-[#141210] mt-0.5 tabular-nums">
                  ${(data.integrations.gemini_est_cost_usd ?? 0).toFixed(4)}
                </p>
                <p className="text-[10px] text-[#92400E] font-semibold">
                  ≈ ₹{(data.integrations.gemini_est_cost_inr ?? 0).toFixed(2)} (est.)
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Errors Today</p>
                <p
                  className={cn(
                    "text-xl font-black mt-0.5 tabular-nums",
                    (data.integrations.gemini_errors_today ?? 0) > 0 ? "text-rose-600" : "text-emerald-700"
                  )}
                >
                  {data.integrations.gemini_errors_today ?? 0}
                </p>
                <p className="text-[10px] text-stone-400">429 / API errors</p>
              </div>
            </div>

            {data.integrations.gemini_last_error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700 font-mono break-all">
                Last error: {data.integrations.gemini_last_error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-stone-100">
              <span className="text-stone-500 font-medium">
                Last call:{" "}
                <span className="font-bold text-[#141210]">
                  {data.integrations.gemini_last_call_at
                    ? new Date(data.integrations.gemini_last_call_at).toLocaleString("en-IN")
                    : "No tracked calls yet"}
                </span>
                {" "}· Exact free-tier / billing balance is on Google AI Studio
              </span>
              <div className="flex items-center gap-3">
                <a
                  href={data.integrations.gemini_usage_url || "https://aistudio.google.com/app/usage"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-extrabold text-[#B45309] hover:text-[#92400E]"
                >
                  <span>AI Studio Usage</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={data.integrations.gemini_billing_url || "https://console.cloud.google.com/billing"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-extrabold text-[#4285F4] hover:underline"
                >
                  <span>Cloud Billing</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* 3. Image Search Fallback Pipeline (1. Google CSE -> 2. Serper.dev) */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-stretch gap-3">
            {/* Google CSE Detailed Card */}
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200/80 text-[#4285F4] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-black text-[#141210] truncate">1. Google Custom Search (CSE)</h2>
                    <p className="text-[11px] text-stone-500 font-medium">Primary image search (95/day free reset)</p>
                  </div>
                </div>
                <StatusBadge ok={Boolean(data.integrations.google_cse_configured)} okLabel="Active" badLabel="Optional / Off" />
              </div>

              <div className="space-y-2">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Remaining Today</p>
                    <p className="text-2xl font-black text-[#141210] tabular-nums leading-tight">
                      {cseRemaining} <span className="text-xs font-bold text-stone-400">of {cseLimit} left</span>
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#4285F4] tabular-nums">{cseUsed} used ({csePct}%)</span>
                </div>
                <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      csePct >= 85 ? "bg-rose-500" : csePct >= 60 ? "bg-amber-500" : "bg-[#4285F4]"
                    )}
                    style={{ width: `${csePct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-stone-100">
                <span className="text-stone-500 font-medium">Resets daily at midnight (safe buffer under 100/day)</span>
                <a
                  href="https://console.cloud.google.com/apis/dashboard"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-extrabold text-[#4285F4] hover:underline"
                >
                  <span>GCP Console</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="hidden lg:flex items-center justify-center text-stone-300">
              <div className="flex flex-col items-center gap-1">
                <ArrowRight className="w-5 h-5" />
                <span className="text-[9.5px] font-bold uppercase tracking-wider">Fallback</span>
              </div>
            </div>

            {/* Serper.dev Detailed Card */}
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 text-[#B45309] flex items-center justify-center shrink-0">
                    <Search className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-black text-[#141210] truncate">2. Serper.dev (Google Images)</h2>
                    <p className="text-[11px] text-stone-500 font-medium">Fallback after Google CSE 95/day free limit</p>
                  </div>
                </div>
                <StatusBadge ok={Boolean(data.integrations.serper_configured)} okLabel="Active" badLabel="Missing Key" />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                  <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Remaining</p>
                  <p className="text-xl font-black text-[#141210] mt-0.5 tabular-nums">
                    {serperBalance !== null ? serperBalance.toLocaleString("en-IN") : "—"}
                  </p>
                  <p className="text-[10px] text-stone-400">Live credits</p>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                  <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Today</p>
                  <p className="text-xl font-black text-[#B45309] mt-0.5 tabular-nums">
                    {data.integrations.serper_used_today ?? 0}
                  </p>
                  <p className="text-[10px] text-stone-400">Tracked calls</p>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                  <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">Total</p>
                  <p className="text-xl font-black text-stone-700 mt-0.5 tabular-nums">
                    {data.integrations.serper_used_total ?? 0}
                  </p>
                  <p className="text-[10px] text-stone-400">Since tracking</p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-stone-100">
                <span className="text-stone-500 font-medium">
                  {data.integrations.serper_rate_limit
                    ? `Rate limit: ${data.integrations.serper_rate_limit} req/sec`
                    : "Cached for 5 min to save calls"}
                </span>
                <a
                  href={serperDashboardUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-extrabold text-[#B45309] hover:text-[#92400E]"
                >
                  <span>Open Dashboard</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* 4. WhatsApp Reverse-OTP Telemetry (All 5 counts + Last Verified) */}
          <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-sm font-black text-[#141210]">WhatsApp Reverse-OTP Telemetry (Today)</h2>
                <p className="text-[11px] text-stone-500 font-medium">
                  Last verified:{" "}
                  <span className="font-bold text-[#141210]">
                    {data.whatsapp.last_verified_at
                      ? new Date(data.whatsapp.last_verified_at).toLocaleString("en-IN")
                      : "No verifications yet"}
                  </span>
                </p>
              </div>
              <StatusBadge ok={data.whatsapp.configured} okLabel="Configured" badLabel="Missing" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { label: "Verified", value: data.whatsapp.today_verified + data.whatsapp.today_consumed, tone: "text-emerald-700" },
                { label: "Pending", value: data.whatsapp.today_pending, tone: "text-amber-700" },
                { label: "Mismatch", value: data.whatsapp.today_mismatch, tone: "text-rose-600" },
                { label: "Expired", value: data.whatsapp.today_expired, tone: "text-stone-600" },
                { label: "Consumed", value: data.whatsapp.today_consumed, tone: "text-[#141210]" },
              ].map((s) => (
                <div key={s.label} className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                  <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">{s.label}</p>
                  <p className={cn("text-2xl font-black mt-0.5 tabular-nums", s.tone)}>{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Complete External API Inventory + Detailed Server Storage Graph */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Full External API Table */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
              <div className="px-5 py-4 border-b border-stone-100">
                <h2 className="text-sm font-black text-[#141210]">All Backend External APIs</h2>
                <p className="text-[11px] text-stone-500 font-medium">Complete audit of every third-party service called by MyVello</p>
              </div>
              <div className="divide-y divide-stone-100 text-xs">
                {[
                  { name: "Google OAuth 2.0", detail: "Social sign-in & account verification", ok: data.integrations.google_oauth_configured, link: "https://console.cloud.google.com/apis/credentials" },
                  { name: "Gemini Vision API", detail: `OCR / Document parser (${data.integrations.gemini_model || "gemini"})`, ok: data.integrations.gemini_configured, link: "https://aistudio.google.com/app/apikey" },
                  { name: "Meta WhatsApp Cloud API", detail: "Inbound Reverse-OTP webhook (free tier)", ok: data.whatsapp.configured, link: "https://developers.facebook.com/apps" },
                  { name: "Mail Transport (SMTP)", detail: `Active driver: ${data.integrations.mail_driver || "smtp"}`, ok: data.integrations.mail_configured, link: null },
                  { name: "Currency Exchange API", detail: data.integrations.fx_api_provider || "open.er-api.com (Frankfurter fallback)", ok: true, link: null },
                  { name: "Web Push Relay", detail: "Lock-screen browser & mobile notifications", ok: Boolean(data.integrations.push_relay_configured), link: null },
                  { name: "Vehicle RC Lookup API", detail: `Provider: ${data.integrations.vehicle_lookup_provider || "none"}`, ok: Boolean(data.integrations.vehicle_lookup_configured), link: null },
                ].map((api) => (
                  <div key={api.name} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-extrabold text-[#141210] truncate">{api.name}</p>
                      <p className="text-[11px] text-stone-500 truncate">{api.detail}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge ok={api.ok} />
                      {api.link && (
                        <a
                          href={api.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-7 h-7 rounded-lg bg-[#FAF8F4] hover:bg-stone-100 border border-[#E7E5E0] flex items-center justify-center text-stone-500"
                          title={`Open ${api.name} console`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Detailed Server Storage Graph */}
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-[#B45309]" />
                  <h2 className="text-sm font-black text-[#141210]">Server Storage</h2>
                </div>
                <span className="text-[11px] font-bold text-stone-500 tabular-nums">
                  App: {formatBytes(data.storage.app_total_bytes ?? data.storage.avatar_bytes)}
                </span>
              </div>

              {diskTotal && diskTotal > 0 && (
                <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] space-y-2">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">Disk Free</p>
                      <p className="text-lg font-black text-[#141210] leading-tight tabular-nums">
                        {formatBytes(diskFree ?? 0)}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-stone-600 tabular-nums">
                      {formatBytes(diskUsed)} / {formatBytes(diskTotal)} ({diskPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-200/80 overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        diskPct >= 85 ? "bg-rose-500" : diskPct >= 65 ? "bg-amber-500" : "bg-emerald-500"
                      )}
                      style={{ width: `${diskPct}%` }}
                    />
                  </div>
                </div>
              )}

              {(() => {
                const categories = [
                  { label: "Profile Avatars", files: data.storage.avatar_files, bytes: data.storage.avatar_bytes, color: "#B45309" },
                  { label: "Vault Documents", files: data.storage.vault_docs_files ?? 0, bytes: data.storage.vault_docs_bytes ?? 0, color: "#2563EB" },
                  { label: "Vehicle Documents", files: data.storage.vehicle_docs_files ?? 0, bytes: data.storage.vehicle_docs_bytes ?? 0, color: "#881337" },
                  { label: "Vehicle Photos", files: data.storage.vehicle_photos_files ?? 0, bytes: data.storage.vehicle_photos_bytes ?? 0, color: "#16A34A" },
                  { label: "Server Logs", files: data.storage.logs_files ?? 0, bytes: data.storage.logs_bytes ?? 0, color: "#78716C" },
                ];
                const appTotal = Math.max(1, categories.reduce((sum, c) => sum + c.bytes, 0));

                return (
                  <div className="space-y-3">
                    <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden flex">
                      {categories.map((cat) => {
                        const share = (cat.bytes / appTotal) * 100;
                        if (share <= 0) return null;
                        return (
                          <div
                            key={cat.label}
                            title={`${cat.label}: ${formatBytes(cat.bytes)} (${share.toFixed(1)}%)`}
                            style={{ width: `${Math.max(2, share)}%`, backgroundColor: cat.color }}
                          />
                        );
                      })}
                    </div>

                    <div className="space-y-1.5 text-xs">
                      {categories.map((cat) => (
                        <div key={cat.label} className="flex items-center justify-between gap-2 py-1 border-b border-stone-100 last:border-0">
                          <span className="inline-flex items-center gap-2 font-semibold text-stone-700 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                            <span className="truncate">{cat.label}</span>
                          </span>
                          <span className="font-bold text-[#141210] tabular-nums shrink-0 text-[11px]">
                            {cat.files} <span className="text-stone-400 font-medium">({formatBytes(cat.bytes)})</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="pt-2 border-t border-stone-100 space-y-1 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-stone-500 font-medium">DB Records (Docs / Veh Docs / Catalog)</span>
                  <span className="font-bold text-[#141210] tabular-nums">
                    {data.storage.documents_count} / {data.storage.vehicle_docs_count ?? 0} / {data.storage.vehicle_catalog_count ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={cn("font-bold tabular-nums", data.queue.failed_jobs_count > 0 ? "text-rose-600" : "text-emerald-700")}>
                    Failed queue jobs: {data.queue.failed_jobs_count}
                  </span>
                  <span className="font-mono font-bold text-stone-500 inline-flex items-center gap-1">
                    <Server className="w-3 h-3" /> PHP {data.php_version} · L{data.laravel_version}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 6. Conditional Failed Jobs Card */}
          {data.queue.recent_failed.length > 0 && (
            <div className="bg-white rounded-2xl border border-rose-200 p-5 space-y-2.5">
              <h2 className="text-sm font-black text-rose-700">
                Recent Failed Queue Jobs ({data.queue.failed_jobs_count})
              </h2>
              <div className="space-y-2">
                {data.queue.recent_failed.map((j) => (
                  <div key={j.id} className="p-3 rounded-xl bg-rose-50/70 border border-rose-100 text-xs">
                    <div className="flex items-center justify-between font-bold text-rose-800">
                      <span>Queue: {j.queue}</span>
                      <span className="font-mono text-[10.5px]">{j.failed_at}</span>
                    </div>
                    <p className="text-[11px] text-rose-700 font-mono mt-1 break-all">{j.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
