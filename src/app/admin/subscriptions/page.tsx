"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminService } from "@/services/adminService";
import {
  AlertCircle,
  Crown,
  IndianRupee,
  Receipt,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SubTransaction {
  id: number;
  user: { id: number; name: string; email: string | null; phone: string | null } | null;
  plan_id: string;
  billing_cycle: string;
  amount: number;
  currency: string;
  status: string;
  gateway: string;
  gateway_payment_id: string | null;
  gateway_order_id: string | null;
  created_at: string | null;
}

const STATUS_PILLS = [
  { key: "all", label: "All Transactions" },
  { key: "paid", label: "Paid" },
  { key: "pending", label: "Pending" },
  { key: "failed", label: "Failed" },
];

export default function AdminSubscriptionsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [kpis, setKpis] = useState({
    mrr: 0,
    total_revenue: 0,
    paid_users: 0,
    free_users: 0,
    pro_users: 0,
    ultra_users: 0,
  });
  const [transactions, setTransactions] = useState<SubTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getSubscriptions(statusFilter);
      setKpis(res.kpis);
      setTransactions(res.transactions);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Could not load subscriptions.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminShell
      title="Subscriptions & Revenue"
      subtitle="Live MRR, paid subscriber breakdown, and Razorpay transaction ledger"
      headerAction={
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E0] text-xs font-bold text-[#141210] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
          <span>Refresh</span>
        </button>
      }
    >
      {/* Revenue & Plan KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>Est. MRR</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1.5 tabular-nums">
            ₹{kpis.mrr.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
            <IndianRupee className="w-3.5 h-3.5 text-[#B45309]" />
            <span>Total Revenue</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#141210] mt-1.5 tabular-nums">
            ₹{kpis.total_revenue.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
            <Crown className="w-3.5 h-3.5 text-[#B45309]" />
            <span>Paid Users</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#B45309] mt-1.5 tabular-nums">
            {kpis.paid_users}
          </p>
          <p className="text-[11px] font-semibold text-stone-400 mt-0.5">
            Pro: {kpis.pro_users} · Ultra: {kpis.ultra_users}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
            <Users className="w-3.5 h-3.5 text-stone-400" />
            <span>Free Users</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-stone-700 mt-1.5 tabular-nums">
            {kpis.free_users}
          </p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {STATUS_PILLS.map((pill) => {
          const active = statusFilter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => setStatusFilter(pill.key)}
              className={cn(
                "px-3 py-1.5 rounded-full text-[11.5px] font-bold whitespace-nowrap transition-all cursor-pointer border",
                active
                  ? "bg-[#141210] text-white border-[#141210]"
                  : "bg-white text-stone-600 border-[#E7E5E0] hover:border-stone-300"
              )}
            >
              {pill.label}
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

      {/* Transactions Ledger */}
      <div className="bg-white rounded-2xl border border-[#E7E5E0] overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-stone-100 bg-[#FAF8F4]/70 flex items-center gap-2">
          <Receipt className="w-4 h-4 text-[#B45309]" />
          <h2 className="text-xs font-black uppercase tracking-wider text-stone-600">
            Payment Transactions Ledger
          </h2>
        </div>

        {loading ? (
          <div className="p-5 space-y-2.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 rounded-xl bg-[#F3EFE8]" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-bold text-[#141210]">No transactions found</p>
            <p className="text-xs text-stone-500">
              Razorpay test &amp; live payments will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-stone-100 text-[10.5px] font-black uppercase tracking-wider text-stone-500">
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Plan &amp; Cycle</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Payment ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAF8F4]/50">
                    <td className="py-3 px-5 font-medium text-stone-600 whitespace-nowrap">
                      {tx.created_at
                        ? new Date(tx.created_at).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </td>
                    <td className="py-3 px-4">
                      {tx.user ? (
                        <div>
                          <p className="font-bold text-[#141210]">{tx.user.name}</p>
                          <p className="text-[11px] text-stone-500">
                            {tx.user.email || (tx.user.phone ? `+${tx.user.phone.replace(/^\+/, "")}` : "—")}
                          </p>
                        </div>
                      ) : (
                        <span className="text-stone-400">Deleted user</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border",
                          tx.plan_id === "ultra"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-[#92400E] border-amber-200"
                        )}
                      >
                        {tx.plan_id}
                      </span>
                      <span className="ml-1.5 text-[11px] text-stone-500 capitalize">
                        {tx.billing_cycle}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-extrabold tabular-nums text-[#141210]">
                      {tx.currency === "USD" ? "$" : "₹"}
                      {tx.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-extrabold border capitalize",
                          tx.status === "paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : tx.status === "pending"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        )}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right font-mono text-[11px] text-stone-500">
                      {tx.gateway_payment_id || tx.gateway_order_id || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
