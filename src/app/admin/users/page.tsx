"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminService, AdminUserItem } from "@/services/adminService";
import { AlertCircle, Search, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminUsersPage() {
  const [items, setItems] = useState<AdminUserItem[]>([]);
  const [search, setSearch] = useState("");
  const [authFilter, setAuthFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getUsers({
        search: search.trim() || undefined,
        auth: authFilter,
        status: statusFilter,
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
  }, [search, authFilter, statusFilter, page]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(t);
  }, [load]);

  const toggleStatus = async (u: AdminUserItem) => {
    const next = u.status === "suspended" ? "active" : "suspended";
    setUpdatingId(u.id);
    try {
      await adminService.updateUserStatus(u.id, next);
      setItems((prev) => prev.map((row) => (row.id === u.id ? { ...row, status: next } : row)));
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Failed to update status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminShell
      title="Users"
      subtitle={`${total} registered account${total === 1 ? "" : "s"}`}
    >
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#E7E5E0] p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search name, email, or phone..."
            className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-semibold text-[#141210] placeholder:text-stone-400 focus:outline-none focus:border-[#B45309]"
          />
        </div>

        <select
          value={authFilter}
          onChange={(e) => {
            setPage(1);
            setAuthFilter(e.target.value);
          }}
          className="h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210]"
        >
          <option value="all">All Auth</option>
          <option value="whatsapp">Has WhatsApp</option>
          <option value="google">Google Linked</option>
          <option value="email">Email Only</option>
          <option value="linked">Both Linked</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-bold text-[#141210]"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F4] border-b border-[#E7E5E0] text-[10.5px] uppercase tracking-wider text-stone-500 font-extrabold">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Auth</th>
                <th className="px-4 py-3">Records</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-400 font-semibold">
                    Loading users...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-400 font-semibold">
                    No users match your filter.
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAF8F4]/70 transition-colors">
                    <td className="px-4 py-3 min-w-[200px]">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#141210] text-white font-black text-xs flex items-center justify-center shrink-0 overflow-hidden">
                          {u.profile_photo ? (
                            <img src={u.profile_photo} alt={u.name} className="w-full h-full object-cover" />
                          ) : (
                            (u.name || "U").charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-extrabold text-[#141210] flex items-center gap-1 truncate">
                            <span className="truncate">{u.name}</span>
                            {u.is_super_admin && (
                              <ShieldCheck className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                            )}
                          </div>
                          <div className="text-[11px] text-stone-500 truncate">
                            {u.email || (u.phone ? `+${u.phone.replace(/^\+/, "")}` : "—")}
                          </div>
                          {u.email && u.phone && (
                            <div className="text-[10.5px] text-emerald-700 font-mono tabular-nums">
                              +{u.phone.replace(/^\+/, "")}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1 flex-wrap">
                        {u.is_google_linked && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                            Google
                          </span>
                        )}
                        {u.phone && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            WhatsApp
                          </span>
                        )}
                        {u.email && !u.is_google_linked && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                            Email
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-stone-600 tabular-nums">
                      E:{u.counts.emis} · S:{u.counts.subscriptions} · D:{u.counts.documents} · V:{u.counts.vehicles}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-stone-500 font-medium">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-extrabold capitalize border",
                          u.status === "active"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : u.status === "suspended"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        )}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {!u.is_super_admin ? (
                        <button
                          type="button"
                          disabled={updatingId === u.id}
                          onClick={() => void toggleStatus(u)}
                          className={cn(
                            "px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:opacity-50",
                            u.status === "suspended"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                          )}
                        >
                          {u.status === "suspended" ? "Reactivate" : "Suspend"}
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-stone-400">Owner</span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {lastPage > 1 && (
          <div className="px-4 py-3 border-t border-stone-100 flex items-center justify-between text-xs">
            <span className="text-stone-500 font-medium">
              Page {page} of {lastPage}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-[#E7E5E0] font-bold disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= lastPage}
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                className="px-3 py-1 rounded-lg border border-[#E7E5E0] font-bold disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
