"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminService, AdminOverviewData } from "@/services/adminService";
import { AlertCircle, CreditCard, FileText, Repeat, Car, Users, ArrowRight } from "lucide-react";

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getOverview()
      .then(setData)
      .catch((err) => {
        setError(err?.response?.data?.message || "Could not load admin overview.");
      })
      .finally(() => setLoading(false));
  }, []);

  const maxCount = data
    ? Math.max(1, ...data.signup_trend.map((d) => d.count))
    : 1;

  return (
    <AdminShell
      title="Overview"
      subtitle="Aggregate platform metrics only — private documents & finances are never exposed."
    >
      {loading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white border border-[#E7E5E0] animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <div className="space-y-5">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Total Users", value: data.users.total, sub: `${data.users.suspended} suspended` },
              { label: "New Today", value: data.users.today, sub: "Since 12:00 AM" },
              { label: "Last 7 Days", value: data.users.last_7_days, sub: "New signups" },
              { label: "Last 30 Days", value: data.users.last_30_days, sub: "New signups" },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs"
              >
                <p className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">{kpi.label}</p>
                <p className="text-3xl font-black text-[#141210] mt-1 tabular-nums">{kpi.value}</p>
                <p className="text-[11px] text-stone-400 font-medium mt-0.5">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* 14-day Signup Trend */}
          <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-[#141210]">14-Day Signup Trend</h2>
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309] hover:text-[#92400E]"
              >
                <span>View all users</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="flex items-end gap-1.5 h-36 pt-2">
              {data.signup_trend.map((d) => {
                const heightPct = Math.max(6, Math.round((d.count / maxCount) * 100));
                return (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-1 min-w-0 group">
                    <span className="text-[10px] font-bold text-stone-500 tabular-nums opacity-0 group-hover:opacity-100 transition-opacity">
                      {d.count}
                    </span>
                    <div
                      className="w-full rounded-t-md transition-all"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: d.count > 0 ? "#B45309" : "#E7E5E0",
                      }}
                      title={`${d.date}: ${d.count} signup(s)`}
                    />
                    <span className="text-[10px] text-stone-400 font-mono truncate max-w-full">
                      {d.date.slice(8)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Auth Breakdown & Module Adoption */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
              <h2 className="text-sm font-black text-[#141210]">Auth Method Breakdown</h2>
              <div className="space-y-2.5 text-xs">
                {[
                  { label: "Google Linked", value: data.auth_breakdown.google_linked, color: "#4285F4" },
                  { label: "WhatsApp Only", value: data.auth_breakdown.whatsapp_only, color: "#25D366" },
                  { label: "Email Only", value: data.auth_breakdown.email_only, color: "#B45309" },
                  { label: "Both Email + WhatsApp", value: data.auth_breakdown.both_linked, color: "#141210" },
                ].map((row) => {
                  const pct = data.users.total > 0 ? Math.round((row.value / data.users.total) * 100) : 0;
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-stone-700">{row.label}</span>
                        <span className="tabular-nums text-[#141210]">
                          {row.value} <span className="text-stone-400 font-medium">({pct}%)</span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: row.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
              <h2 className="text-sm font-black text-[#141210]">Module Records (All Users)</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { label: "EMIs", value: data.modules.emis, icon: CreditCard },
                  { label: "Subscriptions", value: data.modules.subscriptions, icon: Repeat },
                  { label: "Documents", value: data.modules.documents, icon: FileText },
                  { label: "Vehicles", value: data.modules.vehicles, icon: Car },
                  { label: "Family Groups", value: data.modules.families, icon: Users },
                ].map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <div key={mod.label} className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
                      <div className="flex items-center gap-1.5 text-stone-500 text-[11px] font-bold">
                        <Icon className="w-3.5 h-3.5" />
                        <span>{mod.label}</span>
                      </div>
                      <p className="text-xl font-black text-[#141210] mt-1 tabular-nums">{mod.value}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
