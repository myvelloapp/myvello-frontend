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
  Server,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function StatusDot({ ok }: { ok: boolean }) {
  return (
    <span
      className={cn(
        "w-2 h-2 rounded-full shrink-0",
        ok ? "bg-emerald-500" : "bg-stone-300"
      )}
    />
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

  const diskTotal = data?.storage.disk_total_bytes ?? null;
  const diskUsed = data?.storage.disk_used_bytes ?? 0;
  const diskFree = data?.storage.disk_free_bytes ?? (diskTotal ? Math.max(0, diskTotal - diskUsed) : null);
  const diskPct = diskTotal && diskTotal > 0 ? Math.min(100, Math.round((diskUsed / diskTotal) * 100)) : 0;

  return (
    <AdminShell
      title="System Health"
      subtitle="At-a-glance status for AI spend, image quotas, server storage & critical services."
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
                ${(data.integrations.gemini_est_cost_usd ?? 0).toFixed(2)}
              </p>
              <p className="text-[11px] text-stone-500 font-medium mt-0.5 tabular-nums">
                ≈ ₹{(data.integrations.gemini_est_cost_inr ?? 0).toFixed(2)} · {data.integrations.gemini_calls_today ?? 0} calls today
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
              <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                Google CSE Left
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
                Serper.dev Credits
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#141210] mt-1 tabular-nums">
                {data.integrations.serper_balance !== null && data.integrations.serper_balance !== undefined
                  ? data.integrations.serper_balance.toLocaleString("en-IN")
                  : "—"}
              </p>
              <p className="text-[11px] text-stone-500 font-medium mt-0.5 tabular-nums">
                Fallback · {data.integrations.serper_used_today ?? 0} calls today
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
                {diskTotal ? `${diskPct}% used of ${formatBytes(diskTotal)}` : "App files total"}
              </p>
            </div>
          </div>

          {/* 2. Primary Focus Row: AI & Image Pipeline + Storage Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {/* Left (3 cols): Gemini Vision + Image Search Fallback */}
            <div className="lg:col-span-3 bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs flex flex-col justify-between gap-5">
              {/* Gemini Section */}
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#141210] text-amber-400 flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-black text-[#141210]">Gemini Vision API</h2>
                      <p className="text-[11px] text-stone-500 font-mono">
                        {data.integrations.gemini_model || "gemini-3.5-flash-lite"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-[11px]">
                    <a
                      href={data.integrations.gemini_usage_url || "https://aistudio.google.com/app/usage"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#B45309] hover:text-[#92400E]"
                    >
                      AI Studio <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={data.integrations.gemini_billing_url || "https://console.cloud.google.com/billing"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#4285F4] hover:underline"
                    >
                      Billing <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                    <p className="text-[10px] font-bold text-stone-500 uppercase">Calls (Mo)</p>
                    <p className="text-lg font-black text-[#141210] tabular-nums mt-0.5">
                      {data.integrations.gemini_calls_month ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                    <p className="text-[10px] font-bold text-stone-500 uppercase">Tokens (Mo)</p>
                    <p className="text-lg font-black text-[#B45309] tabular-nums mt-0.5">
                      {(data.integrations.gemini_tokens_month ?? 0).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                    <p className="text-[10px] font-bold text-stone-500 uppercase">Errors Today</p>
                    <p className={cn("text-lg font-black tabular-nums mt-0.5", (data.integrations.gemini_errors_today ?? 0) > 0 ? "text-rose-600" : "text-emerald-700")}>
                      {data.integrations.gemini_errors_today ?? 0}
                    </p>
                  </div>
                </div>

                {data.integrations.gemini_last_error && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700 font-mono break-all">
                    {data.integrations.gemini_last_error}
                  </div>
                )}
              </div>

              {/* Image Search Fallback Pipeline */}
              <div className="pt-4 border-t border-stone-100 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-black text-[#141210]">Vehicle Image Search Pipeline</h3>
                  <a
                    href={data.integrations.serper_dashboard_url || "https://serper.dev/dashboard"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B45309] hover:text-[#92400E]"
                  >
                    Serper Dashboard <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
                  <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#141210] inline-flex items-center gap-1.5">
                        <StatusDot ok={Boolean(data.integrations.google_cse_configured)} />
                        1. Google CSE
                      </span>
                      <span className="text-[#4285F4] tabular-nums">{cseUsed}/{cseLimit}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-stone-200 overflow-hidden">
                      <div
                        className={cn("h-full rounded-full", csePct >= 85 ? "bg-rose-500" : "bg-[#4285F4]")}
                        style={{ width: `${csePct}%` }}
                      />
                    </div>
                  </div>

                  <ArrowRight className="w-4 h-4 text-stone-300 hidden sm:block mx-auto" />

                  <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#141210] inline-flex items-center gap-1.5">
                        <StatusDot ok={Boolean(data.integrations.serper_configured)} />
                        2. Serper.dev
                      </span>
                      <span className="text-[#B45309] tabular-nums">
                        {data.integrations.serper_balance !== null && data.integrations.serper_balance !== undefined
                          ? `${data.integrations.serper_balance.toLocaleString("en-IN")} left`
                          : "—"}
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-500 font-medium">
                      Auto-fallback · {data.integrations.serper_used_total ?? 0} total tracked
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right (2 cols): Server Storage Graph */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-[#B45309]" />
                  <h2 className="text-sm font-black text-[#141210]">Server Storage</h2>
                </div>
                <span className="text-[11px] font-bold text-stone-500 tabular-nums">
                  App: {formatBytes(data.storage.app_total_bytes ?? 0)}
                </span>
              </div>

              {diskTotal && diskTotal > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-stone-600">{formatBytes(diskUsed)} used</span>
                    <span className="text-stone-400 tabular-nums">{formatBytes(diskTotal)} total</span>
                  </div>
                  <div className="h-3 rounded-full bg-stone-100 overflow-hidden">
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
                  <div className="space-y-3 pt-1">
                    <div className="h-2 rounded-full bg-stone-100 overflow-hidden flex">
                      {categories.map((cat) => {
                        const share = (cat.bytes / appTotal) * 100;
                        if (share <= 0) return null;
                        return (
                          <div
                            key={cat.label}
                            title={`${cat.label}: ${formatBytes(cat.bytes)}`}
                            style={{ width: `${Math.max(2, share)}%`, backgroundColor: cat.color }}
                          />
                        );
                      })}
                    </div>

                    <div className="divide-y divide-stone-100 text-xs">
                      {categories.map((cat) => (
                        <div key={cat.label} className="flex items-center justify-between py-1.5">
                          <span className="inline-flex items-center gap-2 font-semibold text-stone-700">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                            {cat.label}
                          </span>
                          <span className="text-[11px] font-bold text-[#141210] tabular-nums">
                            {cat.files} <span className="text-stone-400 font-medium">({formatBytes(cat.bytes)})</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* 3. Secondary Row: WhatsApp Today + Service Status Pills */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#141210]">WhatsApp OTP (Today)</h2>
                <span className="text-[11px] text-stone-400 font-medium">
                  {data.whatsapp.last_verified_at
                    ? `Last: ${new Date(data.whatsapp.last_verified_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`
                    : "No activity yet"}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: "Verified", value: data.whatsapp.today_verified + data.whatsapp.today_consumed, tone: "text-emerald-700" },
                  { label: "Pending", value: data.whatsapp.today_pending, tone: "text-amber-700" },
                  { label: "Mismatch", value: data.whatsapp.today_mismatch, tone: "text-rose-600" },
                  { label: "Expired", value: data.whatsapp.today_expired, tone: "text-stone-500" },
                ].map((s) => (
                  <div key={s.label} className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                    <p className={cn("text-xl font-black tabular-nums", s.tone)}>{s.value}</p>
                    <p className="text-[10px] font-bold text-stone-500 uppercase mt-0.5">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#141210]">Critical Services</h2>
                <span className="text-[10.5px] font-mono font-bold text-stone-400 inline-flex items-center gap-1">
                  <Server className="w-3 h-3" /> PHP {data.php_version} · L{data.laravel_version}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {[
                  { name: "Google OAuth", ok: data.integrations.google_oauth_configured },
                  { name: "WhatsApp Cloud", ok: data.whatsapp.configured },
                  { name: "Mail SMTP", ok: data.integrations.mail_configured },
                  { name: "Currency FX", ok: true },
                  { name: "Push Relay", ok: Boolean(data.integrations.push_relay_configured) },
                  { name: "RC Lookup", ok: Boolean(data.integrations.vehicle_lookup_configured) },
                ].map((svc) => (
                  <div
                    key={svc.name}
                    className="px-2.5 py-2 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] flex items-center justify-between gap-1.5"
                  >
                    <span className="font-bold text-[#141210] truncate text-[11px]">{svc.name}</span>
                    {svc.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <StatusDot ok={false} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Conditional Alerts (Only visible when there's a real issue) */}
          {data.queue.recent_failed.length > 0 && (
            <div className="bg-white rounded-2xl border border-rose-200 p-5 space-y-2.5">
              <h2 className="text-sm font-black text-rose-700">
                Failed Queue Jobs ({data.queue.failed_jobs_count})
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
