"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminService, AdminHealthData } from "@/services/adminService";
import { AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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

  return (
    <AdminShell
      title="System Health"
      subtitle="Live WhatsApp OTP webhook stats, API quota usage, storage & failed jobs."
    >
      <div className="flex justify-end">
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E7E5E0] text-xs font-bold hover:bg-stone-50 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <div className="space-y-4">
          {/* WhatsApp Webhook Stats Today */}
          <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-black text-[#141210]">WhatsApp Reverse-OTP (Today)</h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                  data.whatsapp.configured
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                {data.whatsapp.configured ? "Configured" : "Not Configured"}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { label: "Verified", value: data.whatsapp.today_verified + data.whatsapp.today_consumed },
                { label: "Pending", value: data.whatsapp.today_pending },
                { label: "Mismatch", value: data.whatsapp.today_mismatch },
                { label: "Expired", value: data.whatsapp.today_expired },
                { label: "Consumed", value: data.whatsapp.today_consumed },
              ].map((s) => (
                <div key={s.label} className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                  <p className="text-[11px] font-bold text-stone-500">{s.label}</p>
                  <p className="text-xl font-black text-[#141210] mt-0.5 tabular-nums">{s.value}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-stone-500 font-medium">
              Last verified:{" "}
              <span className="font-bold text-[#141210]">
                {data.whatsapp.last_verified_at
                  ? new Date(data.whatsapp.last_verified_at).toLocaleString("en-IN")
                  : "No verifications yet"}
              </span>
            </p>
          </div>

          {/* Integrations & Storage */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 space-y-3">
              <h2 className="text-sm font-black text-[#141210]">Integrations &amp; API Quotas</h2>
              <div className="space-y-2 text-xs">
                {[
                  { label: "Google OAuth", ok: data.integrations.google_oauth_configured },
                  { label: "Gemini Vision API", ok: data.integrations.gemini_configured },
                  { label: "Mail Transport", ok: data.integrations.mail_configured },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between py-1.5 border-b border-stone-100 last:border-0">
                    <span className="font-semibold text-stone-700">{item.label}</span>
                    {item.ok ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                      </span>
                    ) : (
                      <span className="text-rose-600 font-bold">Missing</span>
                    )}
                  </div>
                ))}
                <div className="pt-2 space-y-1">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-stone-700">Google CSE Today</span>
                    <span className="tabular-nums text-[#141210]">
                      {data.integrations.google_cse_used_today} / {data.integrations.google_cse_daily_limit}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#B45309]"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (data.integrations.google_cse_used_today /
                              Math.max(1, data.integrations.google_cse_daily_limit)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 space-y-3">
              <h2 className="text-sm font-black text-[#141210]">Storage &amp; Runtime</h2>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-stone-100">
                  <span className="font-semibold text-stone-700">Avatar Files</span>
                  <span className="font-bold text-[#141210] tabular-nums">
                    {data.storage.avatar_files} ({formatBytes(data.storage.avatar_bytes)})
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-stone-100">
                  <span className="font-semibold text-stone-700">Vault Document Files</span>
                  <span className="font-bold text-[#141210] tabular-nums">{data.storage.documents_count}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-stone-100">
                  <span className="font-semibold text-stone-700">Failed Queue Jobs</span>
                  <span className={`font-bold tabular-nums ${data.queue.failed_jobs_count > 0 ? "text-rose-600" : "text-emerald-700"}`}>
                    {data.queue.failed_jobs_count}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="font-semibold text-stone-700">PHP / Laravel</span>
                  <span className="font-mono text-stone-600">
                    {data.php_version} / {data.laravel_version}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Failed Jobs */}
          {data.queue.recent_failed.length > 0 && (
            <div className="bg-white rounded-2xl border border-rose-200 p-5 space-y-2.5">
              <h2 className="text-sm font-black text-rose-700">Recent Failed Jobs</h2>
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
