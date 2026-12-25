"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { PlanBadge } from "@/components/admin/PlanBadge";
import { adminService, AdminOverviewData } from "@/services/adminService";
import { siteConfigService } from "@/services/siteConfigService";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Car,
  CreditCard,
  Crown,
  FileText,
  Globe,
  IndianRupee,
  RefreshCw,
  Repeat,
  ShieldPlus,
  ToggleLeft,
  TrendingUp,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

function formatRelative(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [planNames, setPlanNames] = useState<Record<"free" | "pro" | "ultra", string>>({
    free: "Free Starter",
    pro: "MyVello Pro",
    ultra: "Ultra",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    adminService
      .getOverview()
      .then(setData)
      .catch((err) => {
        setError(err?.response?.data?.message || "Could not load admin overview.");
      })
      .finally(() => setLoading(false));

    siteConfigService
      .getPublic()
      .then((cfg) => {
        const plans = cfg?.pricing?.plans || [];
        const next: Record<"free" | "pro" | "ultra", string> = {
          free: "Free Starter",
          pro: "MyVello Pro",
          ultra: "Ultra",
        };
        for (const p of plans) {
          const id = (p.id || "").toLowerCase();
          if (id === "free" && p.name) next.free = p.name;
          else if (id === "pro" && p.name) next.pro = p.name;
          else if ((id === "ultra" || id === "family") && p.name) next.ultra = p.name;
        }
        setPlanNames(next);
      })
      .catch(() => {
        // Keep fallback labels if public site config fails
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const maxCount = data
    ? Math.max(1, ...data.signup_trend.map((d) => d.count))
    : 1;

  const totalRecords = data
    ? data.modules.emis +
      data.modules.subscriptions +
      data.modules.documents +
      data.modules.vehicles +
      data.modules.families
    : 0;

  const rev = data?.revenue || {
    mrr: 0,
    total_revenue: 0,
    paid_users: 0,
    free_users: data?.users.total || 0,
    pro_users: 0,
    ultra_users: 0,
  };

  const snap = data?.system_snapshot;

  return (
    <AdminShell
      title="Overview"
      subtitle="Unified snapshot of users, revenue, module adoption & live controls"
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
      {loading && !data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-[#F3EFE8] border border-[#E7E5E0]" />
            ))}
          </div>
          <div className="h-52 rounded-2xl bg-[#F3EFE8] border border-[#E7E5E0]" />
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
          {/* Executive KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Link
              href="/admin/users"
              className="bg-white hover:border-[#B45309]/60 rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                  Total Users
                </span>
                <Users className="w-4 h-4 text-[#B45309]" />
              </div>
              <p className="text-3xl font-black text-[#141210] mt-1.5 tabular-nums">
                {data.users.total}
              </p>
              <p className="text-[11px] font-semibold mt-1 flex items-center gap-1.5">
                <span className="text-emerald-700">+{data.users.today} today</span>
                <span className="text-stone-300">·</span>
                <span className="text-stone-400">{data.users.suspended} suspended</span>
              </p>
            </Link>

            <Link
              href="/admin/subscriptions"
              className="bg-white hover:border-emerald-400 rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                  Est. MRR
                </span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-3xl font-black text-emerald-700 mt-1.5 tabular-nums">
                ₹{rev.mrr.toLocaleString("en-IN")}
              </p>
              <p className="text-[11px] text-stone-400 font-semibold mt-1 inline-flex items-center gap-1">
                <IndianRupee className="w-3 h-3" />
                Total paid: ₹{rev.total_revenue.toLocaleString("en-IN")}
              </p>
            </Link>

            <Link
              href="/admin/subscriptions"
              className="bg-white hover:border-[#B45309]/60 rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                  Paid Subscribers
                </span>
                <Crown className="w-4 h-4 text-[#B45309]" />
              </div>
              <p className="text-3xl font-black text-[#B45309] mt-1.5 tabular-nums">
                {rev.paid_users}
              </p>
              <p className="text-[11px] text-stone-400 font-semibold mt-1">
                Pro: {rev.pro_users} · Ultra: {rev.ultra_users} · Free: {rev.free_users}
              </p>
            </Link>

            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                  Total Records
                </span>
                <FileText className="w-4 h-4 text-stone-400" />
              </div>
              <p className="text-3xl font-black text-[#141210] mt-1.5 tabular-nums">
                {totalRecords}
              </p>
              <p className="text-[11px] text-stone-400 font-semibold mt-1">
                {data.users.last_7_days} signups (7d) · {data.users.last_30_days} (30d)
              </p>
            </div>
          </div>

          {/* Row 2: Fixed 14-Day Signup Trend + Plan Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-black text-[#141210]">14-Day Signup Trend</h2>
                  <p className="text-[11px] text-stone-400 font-medium">
                    Daily new accounts across Web, Google &amp; WhatsApp
                  </p>
                </div>
                <Link
                  href="/admin/users"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309] hover:text-[#92400E] shrink-0"
                >
                  <span>View users</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Explicit pixel heights fix bar collapse bug */}
              <div className="flex items-end justify-between gap-1.5 sm:gap-2 pt-2">
                {data.signup_trend.map((d) => {
                  const barPx = d.count > 0 ? Math.max(16, Math.round((d.count / maxCount) * 116)) : 6;
                  const isPeak = d.count > 0 && d.count === maxCount;
                  const labelDate = new Date(d.date + "T00:00:00").toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                  });

                  return (
                    <div
                      key={d.date}
                      className="flex-1 flex flex-col items-center justify-end gap-1.5 min-w-0 group"
                      title={`${labelDate}: ${d.count} signup${d.count === 1 ? "" : "s"}`}
                    >
                      <span
                        className={cn(
                          "text-[10px] font-extrabold tabular-nums transition-opacity",
                          d.count > 0 ? "text-[#141210] opacity-100" : "text-stone-300 opacity-0 group-hover:opacity-100"
                        )}
                      >
                        {d.count}
                      </span>
                      <div className="w-full h-[116px] flex items-end justify-center">
                        <div
                          className={cn(
                            "w-full max-w-[28px] rounded-t-lg",
                            isPeak
                              ? "bg-gradient-to-t from-[#92400E] to-[#F59E0B] shadow-sm"
                              : d.count > 0
                              ? "bg-[#B45309]"
                              : "bg-[#EFECE6] group-hover:bg-stone-300"
                          )}
                          style={{ height: `${barPx}px` }}
                        />
                      </div>
                      <span className="text-[10px] text-stone-400 font-mono tabular-nums">
                        {d.date.slice(8)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Plan Distribution */}
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-[#141210]">Plan Distribution</h2>
                  <Link href="/admin/pricing" className="text-[11px] font-bold text-[#B45309] hover:underline">
                    Edit plans →
                  </Link>
                </div>

                <div className="space-y-3 text-xs pt-1">
                  {[
                    { id: "free" as const, label: planNames.free, value: rev.free_users, color: "#78716C" },
                    { id: "pro" as const, label: planNames.pro, value: rev.pro_users, color: "#B45309" },
                    { id: "ultra" as const, label: planNames.ultra, value: rev.ultra_users, color: "#141210" },
                  ].map((tier) => {
                    const pct = data.users.total > 0 ? Math.round((tier.value / data.users.total) * 100) : 0;
                    return (
                      <div key={tier.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <div className="flex items-center gap-2 min-w-0">
                            <PlanBadge planId={tier.id} />
                            <span className="text-stone-700 truncate">{tier.label}</span>
                          </div>
                          <span className="tabular-nums text-[#141210] shrink-0">
                            {tier.value}{" "}
                            <span className="text-stone-400 font-medium">({pct}%)</span>
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: tier.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <Link
                href="/admin/subscriptions"
                className="w-full h-9 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-[#E7E5E0] text-xs font-bold text-[#141210] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Open Subscriptions Ledger</span>
                <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
              </Link>
            </div>
          </div>

          {/* Row 3: Auth Breakdown & Module Records */}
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
              <h2 className="text-sm font-black text-[#141210]">Module Adoption (All Users)</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { label: "EMIs", value: data.modules.emis, icon: CreditCard, tint: "text-emerald-700 bg-emerald-50 border-emerald-200/80" },
                  { label: "Vehicles", value: data.modules.vehicles, icon: Car, tint: "text-[#881337] bg-rose-50 border-rose-200/80" },
                  { label: "Subscriptions", value: data.modules.subscriptions, icon: Repeat, tint: "text-violet-700 bg-violet-50 border-violet-200/80" },
                  { label: "Documents", value: data.modules.documents, icon: FileText, tint: "text-[#B45309] bg-amber-50 border-amber-200/80" },
                  { label: "Family Groups", value: data.modules.families, icon: Users, tint: "text-stone-700 bg-stone-100 border-stone-200" },
                ].map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <div key={mod.label} className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <span className={cn("w-7 h-7 rounded-lg border flex items-center justify-center shrink-0", mod.tint)}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[11px] font-bold text-stone-600 truncate">{mod.label}</span>
                      </div>
                      <p className="text-2xl font-black text-[#141210] tabular-nums">{mod.value}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 4: Recent Signups + Quick Control Center */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Recent Signups */}
            <div className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
              <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between">
                <h2 className="text-sm font-black text-[#141210]">Recent Signups</h2>
                <Link href="/admin/users" className="text-[11px] font-bold text-[#B45309] hover:underline">
                  Manage all →
                </Link>
              </div>
              <div className="divide-y divide-stone-100">
                {(data.recent_users || []).length === 0 ? (
                  <p className="p-6 text-center text-xs text-stone-400 font-semibold">No recent signups.</p>
                ) : (
                  (data.recent_users || []).map((u) => {
                    const planId = (u.current_plan_id || "free").toLowerCase();
                    return (
                      <Link
                        key={u.id}
                        href="/admin/users"
                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#FAF8F4]/70 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[#141210] text-amber-400 text-[11px] font-black flex items-center justify-center shrink-0 overflow-hidden">
                            {u.profile_photo ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={u.profile_photo} alt={u.name} className="w-full h-full object-cover" />
                            ) : (
                              (u.name || "U").charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#141210] truncate">{u.name}</p>
                            <p className="text-[11px] text-stone-500 truncate">
                              {u.email || (u.phone ? `+${u.phone.replace(/^\+/, "")}` : "—")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <PlanBadge planId={planId} />
                          <span className="text-[10.5px] text-stone-400 font-medium whitespace-nowrap">
                            {formatRelative(u.created_at)}
                          </span>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </div>

            {/* Quick Control Center */}
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-5 shadow-2xs space-y-3">
              <h2 className="text-sm font-black text-[#141210]">Platform Control Center</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    href: "/admin/health",
                    title: "System Health",
                    status: snap && snap.failed_jobs > 0 ? `${snap.failed_jobs} failed job(s)` : "All systems healthy",
                    good: !snap || snap.failed_jobs === 0,
                    icon: Activity,
                  },
                  {
                    href: "/admin/flags",
                    title: "Feature Flags",
                    status: snap
                      ? snap.maintenance_mode
                        ? "Maintenance ON"
                        : `${snap.flags_enabled} / ${snap.flags_total} enabled`
                      : "Manage switches",
                    good: !snap?.maintenance_mode,
                    icon: ToggleLeft,
                  },
                  {
                    href: "/admin/seo",
                    title: "SEO & Analytics",
                    status: snap
                      ? `GA4: ${snap.ga4_enabled ? "ON" : "OFF"} · GSC: ${snap.gsc_connected ? "Set" : "Pending"}`
                      : "Scripts & Meta",
                    good: Boolean(snap?.ga4_enabled),
                    icon: Globe,
                  },
                  {
                    href: "/admin/team",
                    title: "Team & Access",
                    status: snap ? `${snap.admin_team_count} admin account(s)` : "Manage roles",
                    good: true,
                    icon: ShieldPlus,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <Link
                      key={card.href}
                      href={card.href}
                      className="p-3.5 rounded-xl bg-[#FAF8F4] hover:bg-white border border-[#E7E5E0] hover:border-[#B45309]/50 transition-all flex items-start gap-3 group"
                    >
                      <span className="w-9 h-9 rounded-xl bg-white border border-[#E7E5E0] flex items-center justify-center text-[#141210] group-hover:text-[#B45309] shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#141210]">{card.title}</p>
                        <p
                          className={cn(
                            "text-[11px] font-semibold mt-0.5 truncate",
                            card.good ? "text-emerald-700" : "text-rose-600"
                          )}
                        >
                          {card.status}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
              <p className="text-[11px] text-stone-400 font-medium pt-1">
                Privacy guarantee: Aggregate counts and metadata only — private user documents &amp; finances are never exposed.
              </p>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
