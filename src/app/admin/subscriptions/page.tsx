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

function getPlanBadgeStyle(planId: string) {
  const id = (planId || "").toLowerCase();
  if (id === "ultra" || id === "family") {
    return {
      label: "ULTRA",
      pill: "bg-[#141210] text-amber-300 border-[#292524]",
      dot: "bg-amber-400",
    };
  }
  if (id === "pro") {
    return {
      label: "PRO",
      pill: "bg-amber-50 text-[#92400E] border-amber-200/90",
      dot: "bg-[#B45309]",
    };
  }
  return {
    label: (planId || "FREE").toUpperCase(),
    pill: "bg-[#F3EFE8] text-stone-600 border-[#E7E5E0]",
    dot: "bg-stone-400",
  };
}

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
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
              Est. MRR
            </span>
            <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0">
              <TrendingUp className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-700 mt-2 tabular-nums">
            ₹{kpis.mrr.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
              Total Revenue
            </span>
            <span className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200/80 text-[#B45309] flex items-center justify-center shrink-0">
              <IndianRupee className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#141210] mt-2 tabular-nums">
            ₹{kpis.total_revenue.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
              Paid Users
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#141210] border border-[#292524] text-amber-300 flex items-center justify-center shrink-0">
              <Crown className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#141210] mt-2 tabular-nums">
            {kpis.paid_users}
          </p>
          <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200/90 text-[#92400E] text-[10px] font-extrabold tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B45309]" />
              Pro: {kpis.pro_users}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#141210] border border-[#292524] text-amber-300 text-[10px] font-extrabold tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              Ultra: {kpis.ultra_users}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
              Free Users
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#F3EFE8] border border-[#E7E5E0] text-stone-500 flex items-center justify-center shrink-0">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-stone-700 mt-2 tabular-nums">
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
                      {(() => {
                        const style = getPlanBadgeStyle(tx.plan_id);
                        return (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border",
                              style.pill
                            )}
                          >
                            <span className={cn("w-1.5 h-1.5 rounded-full", style.dot)} />
                            {style.label}
                          </span>
                        );
                      })()}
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
                          "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border capitalize",
                          tx.status === "paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : tx.status === "pending"
                            ? "bg-[#FAF8F4] text-stone-600 border-[#E7E5E0]"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        )}
                      >
                        <span
                          className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            tx.status === "paid"
                              ? "bg-emerald-500"
                              : tx.status === "pending"
                              ? "bg-amber-400"
                              : "bg-rose-500"
                          )}
                        />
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
