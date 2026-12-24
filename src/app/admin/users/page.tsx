"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { FancySelect, FancySelectOption } from "@/components/admin/FancySelect";
import { DatePicker } from "@/components/admin/DatePicker";
import { adminService, AdminUserItem } from "@/services/adminService";
import {
  AlertCircle,
  ArrowUpDown,
  CalendarDays,
  Car,
  CheckCircle2,
  CreditCard,
  Crown,
  Download,
  FileText,
  Mail,
  RefreshCw,
  Repeat,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const AUTH_PILLS = [
  { key: "all", label: "All Users" },
  { key: "google", label: "Google" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "email", label: "Email" },
  { key: "linked", label: "Both Linked" },
];

const STATUS_OPTIONS: FancySelectOption[] = [
  { value: "all", label: "All Status", dotColor: "bg-stone-300" },
  { value: "active", label: "Active", dotColor: "bg-emerald-500" },
  { value: "suspended", label: "Suspended", dotColor: "bg-rose-500" },
  { value: "pending", label: "Pending", dotColor: "bg-amber-500" },
];

const PLAN_FILTER_OPTIONS: FancySelectOption[] = [
  { value: "all", label: "All Plans", dotColor: "bg-stone-300" },
  { value: "free", label: "Free", dotColor: "bg-stone-400" },
  { value: "pro", label: "Pro", dotColor: "bg-amber-500" },
  { value: "ultra", label: "Ultra", dotColor: "bg-emerald-500" },
];

const PLAN_ASSIGN_OPTIONS: FancySelectOption[] = [
  { value: "free", label: "Free", dotColor: "bg-stone-400" },
  { value: "pro", label: "Pro", dotColor: "bg-amber-500" },
  { value: "ultra", label: "Ultra", dotColor: "bg-emerald-500" },
];

const PLAN_DURATION_OPTIONS: FancySelectOption[] = [
  { value: "1m", label: "1 Month" },
  { value: "1y", label: "1 Year" },
  { value: "lifetime", label: "Lifetime" },
];

const SORT_OPTIONS: FancySelectOption[] = [
  { value: "newest", label: "Newest", hint: "Latest signups first" },
  { value: "last_active", label: "Last Active", hint: "Recent activity first" },
  { value: "most_records", label: "Most Records", hint: "Highest module usage" },
];

const DATE_PRESET_OPTIONS: FancySelectOption[] = [
  { value: "all", label: "All Time", hint: "Every registered user" },
  { value: "today", label: "Today", hint: "Joined today (IST)" },
  { value: "yesterday", label: "Yesterday", hint: "Joined yesterday" },
  { value: "7d", label: "Last 7 Days", hint: "Past week signups" },
  { value: "30d", label: "Last 30 Days", hint: "Past month signups" },
  { value: "this_month", label: "This Month", hint: "Current calendar month" },
  { value: "custom", label: "Custom Range", hint: "Pick start & end date" },
];

function toDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function resolveDateRange(preset: string, customFrom: string, customTo: string): { from?: string; to?: string } {
  if (preset === "all") return {};
  if (preset === "custom") {
    return {
      from: customFrom || undefined,
      to: customTo || undefined,
    };
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (preset === "today") {
    const s = toDateInputValue(today);
    return { from: s, to: s };
  }
  if (preset === "yesterday") {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    const s = toDateInputValue(y);
    return { from: s, to: s };
  }
  if (preset === "7d") {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return { from: toDateInputValue(start), to: toDateInputValue(today) };
  }
  if (preset === "30d") {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return { from: toDateInputValue(start), to: toDateInputValue(today) };
  }
  if (preset === "this_month") {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { from: toDateInputValue(start), to: toDateInputValue(today) };
  }
  return {};
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function relativeJoined(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const diffMins = Math.floor((Date.now() - d.getTime()) / (1000 * 60));
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 30) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function GoogleMiniIcon() {
  return (
    <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
      <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
      <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function WhatsAppMiniIcon() {
  return (
    <svg className="w-3 h-3 shrink-0" viewBox="0 0 32 32" aria-hidden="true">
      <path fill="#25D366" d="M16 3C8.82 3 3 8.82 3 16c0 2.3.6 4.55 1.74 6.53L3 29l6.65-1.74A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z" />
      <path fill="#FFFFFF" d="M22.5 19.35c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z" />
    </svg>
  );
}

export default function AdminUsersPage() {
  const [items, setItems] = useState<AdminUserItem[]>([]);
  const [search, setSearch] = useState("");
  const [authFilter, setAuthFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [datePreset, setDatePreset] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);
  const [assignPlan, setAssignPlan] = useState<string>("free");
  const [assignDuration, setAssignDuration] = useState<"1m" | "1y" | "lifetime">("1m");
  const [savingPlan, setSavingPlan] = useState(false);

  useEffect(() => {
    if (selectedUser) {
      setAssignPlan((selectedUser.current_plan_id || "free").toLowerCase());
      setAssignDuration("1m");
    }
  }, [selectedUser]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const range = resolveDateRange(datePreset, dateFrom, dateTo);
      const res = await adminService.getUsers({
        search: search.trim() || undefined,
        auth: authFilter,
        status: statusFilter,
        plan: planFilter,
        sort: sortBy,
        date_from: range.from,
        date_to: range.to,
        page,
      });
      setItems(res.items);
      setTotal(res.pagination.total);
      setLastPage(res.pagination.last_page);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [search, authFilter, statusFilter, planFilter, sortBy, datePreset, dateFrom, dateTo, page]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 220);
    return () => window.clearTimeout(t);
  }, [load]);

  const stats = useMemo(() => {
    const active = items.filter((u) => u.status === "active").length;
    const whatsapp = items.filter((u) => Boolean(u.phone)).length;
    const google = items.filter((u) => u.is_google_linked).length;
    return { active, whatsapp, google };
  }, [items]);

  const handleChangePlan = async (u: AdminUserItem) => {
    setSavingPlan(true);
    setError(null);
    try {
      const updated = await adminService.updateUserPlan(u.id, assignPlan, assignDuration);
      setItems((prev) =>
        prev.map((row) =>
          row.id === u.id
            ? {
                ...row,
                current_plan_id: updated.current_plan_id,
                plan_expires_at: updated.plan_expires_at,
              }
            : row
        )
      );
      setSelectedUser((prev) =>
        prev && prev.id === u.id
          ? {
              ...prev,
              current_plan_id: updated.current_plan_id,
              plan_expires_at: updated.plan_expires_at,
            }
          : prev
      );
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Failed to update user plan.");
    } finally {
      setSavingPlan(false);
    }
  };

  const toggleStatus = async (u: AdminUserItem) => {
    const next = u.status === "suspended" ? "active" : "suspended";
    setUpdatingId(u.id);
    try {
      await adminService.updateUserStatus(u.id, next);
      setItems((prev) => prev.map((row) => (row.id === u.id ? { ...row, status: next } : row)));
      setSelectedUser((prev) => (prev && prev.id === u.id ? { ...prev, status: next } : prev));
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Failed to update status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = () => {
    if (items.length === 0) return;
    const headers = ["ID", "Name", "Email", "Phone", "Google", "Status", "EMIs", "Subscriptions", "Documents", "Vehicles", "Joined"];
    const rows = items.map((u) => [
      u.id,
      `"${(u.name || "").replace(/"/g, '""')}"`,
      u.email || "",
      u.phone ? `+${u.phone.replace(/^\+/, "")}` : "",
      u.is_google_linked ? "Yes" : "No",
      u.status,
      u.counts.emis,
      u.counts.subscriptions,
      u.counts.documents,
      u.counts.vehicles,
      u.created_at || "",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `myvello-users-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title="Users Directory"
      subtitle={`${total} registered account${total === 1 ? "" : "s"} across MyVello`}
      headerAction={
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={items.length === 0}
          className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E0] text-xs font-bold text-[#141210] transition-colors cursor-pointer disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export CSV</span>
        </button>
      }
    >
      {/* Quick Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total Registered", value: total, accent: "text-[#141210]", dot: "bg-[#B45309]" },
          { label: "Active (Page)", value: stats.active, accent: "text-emerald-700", dot: "bg-emerald-500" },
          { label: "WhatsApp Linked", value: stats.whatsapp, accent: "text-[#128C7E]", dot: "bg-[#25D366]" },
          { label: "Google Linked", value: stats.google, accent: "text-[#4285F4]", dot: "bg-[#4285F4]" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs flex flex-col justify-between"
          >
            <div className="flex items-center gap-1.5">
              <span className={cn("w-2 h-2 rounded-full", kpi.dot)} />
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider truncate">
                {kpi.label}
              </span>
            </div>
            <p className={cn("text-2xl sm:text-3xl font-black mt-1.5 tabular-nums", kpi.accent)}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E7E5E0] p-3.5 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search by name, email, or WhatsApp number..."
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] placeholder:text-stone-400 focus:outline-none focus:border-[#B45309] focus:bg-white transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setPage(1);
                  setSearch("");
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#141210] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <FancySelect
            value={datePreset}
            onChange={(val) => {
              setPage(1);
              setDatePreset(val);
              if (val !== "custom") {
                setDateFrom("");
                setDateTo("");
              }
            }}
            options={DATE_PRESET_OPTIONS}
            icon={<CalendarDays className="w-3.5 h-3.5" />}
          />

          <FancySelect
            value={planFilter}
            onChange={(val) => {
              setPage(1);
              setPlanFilter(val);
            }}
            options={PLAN_FILTER_OPTIONS}
            icon={<Crown className="w-3.5 h-3.5" />}
          />

          <FancySelect
            value={statusFilter}
            onChange={(val) => {
              setPage(1);
              setStatusFilter(val);
            }}
            options={STATUS_OPTIONS}
          />

          <FancySelect
            value={sortBy}
            onChange={(val) => {
              setPage(1);
              setSortBy(val);
            }}
            options={SORT_OPTIONS}
            icon={<ArrowUpDown className="w-3.5 h-3.5" />}
            prefix="Sort:"
          />

          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            title="Refresh list"
            className="w-10 h-10 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-[#E7E5E0] flex items-center justify-center text-stone-600 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </button>
        </div>

        {/* Custom Start / End Date Picker Row (DB-backed) */}
        {datePreset === "custom" && (
          <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
              <CalendarDays className="w-3.5 h-3.5 text-[#B45309]" />
              Joined Date
            </span>
            <div className="flex items-center gap-2.5 flex-wrap">
              <DatePicker
                label="From"
                value={dateFrom}
                max={dateTo || undefined}
                placeholder="Start date"
                onChange={(val) => {
                  setPage(1);
                  setDateFrom(val);
                }}
              />
              <DatePicker
                label="To"
                value={dateTo}
                min={dateFrom || undefined}
                placeholder="End date"
                onChange={(val) => {
                  setPage(1);
                  setDateTo(val);
                }}
              />
              {(dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setDateFrom("");
                    setDateTo("");
                    setDatePreset("all");
                  }}
                  className="h-9 px-3 rounded-lg text-[11px] font-bold text-stone-600 hover:text-[#141210] hover:bg-white border border-transparent hover:border-[#E7E5E0] transition-colors cursor-pointer"
                >
                  Clear dates
                </button>
              )}
            </div>
          </div>
        )}

        {/* Auth Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {AUTH_PILLS.map((pill) => {
            const active = authFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setPage(1);
                  setAuthFilter(pill.key);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-full text-[11.5px] font-bold whitespace-nowrap transition-all cursor-pointer border",
                  active
                    ? "bg-[#141210] text-white border-[#141210]"
                    : "bg-[#FAF8F4] text-stone-600 border-[#E7E5E0] hover:border-stone-300"
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F4] border-b border-[#E7E5E0] text-[10.5px] uppercase tracking-wider text-stone-500 font-extrabold">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-4 py-3.5">Plan</th>
                <th className="px-4 py-3.5">Auth Methods</th>
                <th className="px-4 py-3.5">Module Records</th>
                <th className="px-4 py-3.5">Last Active</th>
                <th className="px-4 py-3.5">Joined</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading && (
                <>
                  {[1, 2, 3, 4].map((i) => (
                    <tr key={i}>
                      <td colSpan={8} className="px-5 py-3">
                        <div className="h-10 rounded-xl bg-[#F3EFE8]" />
                      </td>
                    </tr>
                  ))}
                </>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-stone-400 font-semibold">
                    No accounts match your search or filter.
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((u) => {
                  const totalRecs =
                    u.counts.emis +
                    u.counts.subscriptions +
                    u.counts.documents +
                    u.counts.vehicles +
                    (u.counts.families ?? 0);
                  return (
                    <tr
                      key={u.id}
                      onClick={() => setSelectedUser(u)}
                      className="hover:bg-amber-50/40 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-3.5 min-w-[230px]">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#141210] text-amber-400 font-black text-xs flex items-center justify-center shrink-0 overflow-hidden ring-2 ring-[#E7E5E0]">
                            {u.profile_photo ? (
                              <img
                                src={u.profile_photo}
                                alt={u.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              (u.name || "U").charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-extrabold text-[13px] text-[#141210] flex items-center gap-1.5 truncate">
                              <span className="truncate">{u.name}</span>
                              {u.is_super_admin && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#141210] text-amber-400 text-[9.5px] font-black uppercase tracking-wider shrink-0">
                                  <ShieldCheck className="w-2.5 h-2.5" />
                                  Owner
                                </span>
                              )}
                            </div>
                            <div className="text-[11.5px] text-stone-500 truncate mt-0.5">
                              {u.email || (u.phone ? `+${u.phone.replace(/^\+/, "")}` : "—")}
                            </div>
                            {u.email && u.phone && (
                              <div className="text-[10.5px] text-[#128C7E] font-mono font-semibold tabular-nums">
                                +{u.phone.replace(/^\+/, "")}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {(() => {
                          const planId = (u.current_plan_id || "free").toLowerCase();
                          return (
                            <div>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border",
                                  planId === "ultra"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : planId === "pro"
                                    ? "bg-amber-50 text-[#92400E] border-amber-300"
                                    : "bg-stone-100 text-stone-600 border-stone-200"
                                )}
                              >
                                <Crown className="w-2.5 h-2.5" />
                                {planId}
                              </span>
                              {planId !== "free" && u.plan_expires_at && (
                                <p className="text-[10px] text-stone-400 mt-0.5">
                                  Exp {new Date(u.plan_expires_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                                </p>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {u.is_google_linked && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 text-[10.5px] font-bold">
                              <GoogleMiniIcon />
                              Google
                            </span>
                          )}
                          {u.phone && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10.5px] font-bold">
                              <WhatsAppMiniIcon />
                              WhatsApp
                            </span>
                          )}
                          {u.email && !u.is_google_linked && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-[10.5px] font-bold">
                              <Mail className="w-3 h-3" />
                              Email
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-bold tabular-nums">
                          <span title="EMIs" className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-700">
                            E {u.counts.emis}
                          </span>
                          <span title="Subscriptions" className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-700">
                            S {u.counts.subscriptions}
                          </span>
                          <span title="Documents" className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-700">
                            D {u.counts.documents}
                          </span>
                          <span title="Vehicles" className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-700">
                            V {u.counts.vehicles}
                          </span>
                          <span title="Family Groups" className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-700">
                            F {u.counts.families ?? 0}
                          </span>
                          {totalRecs > 0 && (
                            <span className="text-stone-400 font-medium pl-0.5">({totalRecs})</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-bold text-[#141210]">
                          {relativeJoined(u.last_active_at)}
                        </div>
                        <div className="text-[10.5px] text-stone-400 tabular-nums">
                          {formatBytes(u.storage_bytes)}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-bold text-[#141210]">
                          {relativeJoined(u.created_at)}
                        </div>
                        <div className="text-[10.5px] text-stone-400">
                          {u.created_at
                            ? new Date(u.created_at).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold capitalize border",
                            u.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : u.status === "suspended"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          )}
                        >
                          <span
                            className={cn(
                              "w-1.5 h-1.5 rounded-full",
                              u.status === "active"
                                ? "bg-emerald-500"
                                : u.status === "suspended"
                                ? "bg-rose-500"
                                : "bg-amber-500"
                            )}
                          />
                          {u.status}
                        </span>
                      </td>

                      <td
                        className="px-5 py-3.5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedUser(u)}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#FAF8F4] hover:bg-stone-100 text-stone-700 border border-[#E7E5E0] cursor-pointer"
                          >
                            Details
                          </button>
                          {!u.is_super_admin && (
                            <button
                              type="button"
                              disabled={updatingId === u.id}
                              onClick={() => void toggleStatus(u)}
                              className={cn(
                                "px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:opacity-50",
                                u.status === "suspended"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                  : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                              )}
                            >
                              {u.status === "suspended" ? "Reactivate" : "Suspend"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {lastPage > 1 && (
          <div className="px-5 py-3 border-t border-stone-100 flex items-center justify-between text-xs bg-[#FAF8F4]/60">
            <span className="text-stone-500 font-semibold">
              Page {page} of {lastPage} · {total} total
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg bg-white border border-[#E7E5E0] font-bold disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= lastPage}
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                className="px-3 py-1 rounded-lg bg-white border border-[#E7E5E0] font-bold disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Detail Slide-Over Drawer */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedUser(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white h-full shadow-2xl border-l border-[#E7E5E0] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-[#EFEAE0] flex items-center justify-between">
              <h2 className="text-sm font-black text-[#141210]">Account Details</h2>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="w-8 h-8 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Profile Header */}
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-full bg-[#141210] text-amber-400 font-black text-xl flex items-center justify-center shrink-0 overflow-hidden ring-2 ring-amber-200/80">
                  {selectedUser.profile_photo ? (
                    <img
                      src={selectedUser.profile_photo}
                      alt={selectedUser.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (selectedUser.name || "U").charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-base font-black text-[#141210] truncate">
                      {selectedUser.name}
                    </h3>
                    {selectedUser.is_super_admin && (
                      <ShieldCheck className="w-4 h-4 text-[#B45309] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-stone-500 truncate">
                    User ID #{selectedUser.id} · {selectedUser.preferred_currency} · {selectedUser.timezone}
                  </p>
                </div>
              </div>

              {/* Verified Contact Channels */}
              <div className="rounded-2xl bg-[#FAF8F4] border border-[#E7E5E0] divide-y divide-[#EFEAE0] text-xs">
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-stone-500 font-semibold flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" /> Email
                  </span>
                  <span className="font-bold text-[#141210] flex items-center gap-1 truncate">
                    {selectedUser.email || "Not added"}
                    {selectedUser.email_verified_at && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-stone-500 font-semibold flex items-center gap-1.5">
                    <WhatsAppMiniIcon /> WhatsApp
                  </span>
                  <span className="font-bold text-[#141210] font-mono flex items-center gap-1">
                    {selectedUser.phone ? `+${selectedUser.phone.replace(/^\+/, "")}` : "Not linked"}
                    {selectedUser.phone_verified_at && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-stone-500 font-semibold">Last Active</span>
                  <span className="font-bold text-[#141210]">
                    {selectedUser.last_active_at
                      ? relativeJoined(selectedUser.last_active_at)
                      : "No active session"}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-stone-500 font-semibold">Storage Used</span>
                  <span className="font-bold text-[#141210] tabular-nums">
                    {formatBytes(selectedUser.storage_bytes)}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-stone-500 font-semibold">Onboarding</span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-extrabold border",
                      selectedUser.has_completed_onboarding
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    )}
                  >
                    {selectedUser.has_completed_onboarding ? "Completed" : "Pending"}
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <span className="text-stone-500 font-semibold">Joined</span>
                  <span className="font-bold text-[#141210]">
                    {selectedUser.created_at
                      ? new Date(selectedUser.created_at).toLocaleString("en-IN")
                      : "—"}
                  </span>
                </div>
              </div>

              {/* Subscription Plan Manual Override */}
              <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-stone-500">
                    <Crown className="w-3.5 h-3.5 text-[#B45309]" />
                    Subscription Plan
                  </span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border",
                      (selectedUser.current_plan_id || "free").toLowerCase() === "ultra"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : (selectedUser.current_plan_id || "free").toLowerCase() === "pro"
                        ? "bg-amber-50 text-[#92400E] border-amber-300"
                        : "bg-stone-100 text-stone-600 border-stone-200"
                    )}
                  >
                    {(selectedUser.current_plan_id || "free").toUpperCase()}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <FancySelect
                    value={assignPlan}
                    onChange={setAssignPlan}
                    options={PLAN_ASSIGN_OPTIONS}
                    menuAlign="left"
                  />
                  {assignPlan !== "free" && (
                    <FancySelect
                      value={assignDuration}
                      onChange={(v) => setAssignDuration(v as "1m" | "1y" | "lifetime")}
                      options={PLAN_DURATION_OPTIONS}
                      menuAlign="left"
                    />
                  )}
                  <button
                    type="button"
                    disabled={savingPlan}
                    onClick={() => void handleChangePlan(selectedUser)}
                    className="h-10 px-4 rounded-xl bg-[#141210] hover:bg-stone-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {savingPlan ? "Saving..." : "Update Plan"}
                  </button>
                </div>
                {selectedUser.plan_expires_at && (selectedUser.current_plan_id || "free") !== "free" && (
                  <p className="text-[11px] text-stone-500">
                    Expires: {new Date(selectedUser.plan_expires_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                  </p>
                )}
              </div>

              {/* Module Record Counts */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-stone-400">
                  Module Usage (Counts Only)
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: "EMIs", value: selectedUser.counts.emis, icon: CreditCard },
                    { label: "Subscriptions", value: selectedUser.counts.subscriptions, icon: Repeat },
                    { label: "Documents", value: selectedUser.counts.documents, icon: FileText },
                    { label: "Vehicles", value: selectedUser.counts.vehicles, icon: Car },
                    { label: "Families", value: selectedUser.counts.families ?? 0, icon: ShieldCheck },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <div
                        key={m.label}
                        className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0]"
                      >
                        <div className="flex items-center gap-1.5 text-stone-500 text-[11px] font-bold">
                          <Icon className="w-3.5 h-3.5" />
                          <span>{m.label}</span>
                        </div>
                        <p className="text-2xl font-black text-[#141210] mt-1 tabular-nums">
                          {m.value}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/70 text-[11px] text-amber-900 font-medium leading-relaxed">
                <strong>Privacy protected:</strong> Admin only views aggregate record counts and account metadata — never private document files or financial amounts.
              </div>
            </div>

            {!selectedUser.is_super_admin && (
              <div className="p-4 border-t border-[#EFEAE0] bg-[#FAF8F4]">
                <button
                  type="button"
                  disabled={updatingId === selectedUser.id}
                  onClick={() => void toggleStatus(selectedUser)}
                  className={cn(
                    "w-full h-11 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50",
                    selectedUser.status === "suspended"
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-rose-600 hover:bg-rose-700 text-white"
                  )}
                >
                  {selectedUser.status === "suspended"
                    ? "Reactivate Account"
                    : "Suspend Account"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
