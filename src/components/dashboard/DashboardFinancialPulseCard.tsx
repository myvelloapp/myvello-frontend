"use client";

import React from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { formatCurrency } from "@/lib/formatters";

interface DashboardDiscoveriesStripProps {
  pendingCount: number;
  onTap: () => void;
}

/**
 * Compact Smart Discoveries prompt strip — hidden completely when count === 0.
 * Exact 1:1 Web match to Android `DashboardDiscoveriesStrip`.
 */
export function DashboardDiscoveriesStrip({
  pendingCount,
  onTap,
}: DashboardDiscoveriesStripProps) {
  if (pendingCount <= 0) return null;

  return (
    <button
      type="button"
      onClick={onTap}
      className="group w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-[15px] bg-[#FEF6E4] hover:bg-[#FDF0D1] border border-[#F3D9A4] transition-colors cursor-pointer active:scale-[0.99] text-left touch-manipulation"
    >
      <span className="w-7 h-7 rounded-[9px] bg-[#FDE6B0] text-[#B45309] flex items-center justify-center shrink-0">
        <Sparkles className="w-3.5 h-3.5 stroke-[2.2]" />
      </span>
      <span className="flex-1 min-w-0 truncate text-[12px] font-bold text-[#451A03]">
        {pendingCount} new {pendingCount === 1 ? "bill" : "bills"} detected &bull; Tap to review
      </span>
      <ChevronRight className="w-4 h-4 text-[#B45309] shrink-0 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

interface DashboardFinancialPulseCardProps {
  monthlyEmis: number;
  monthlySubs: number;
  totalLoanRemaining: number;
  totalLoanOriginal: number;
  activeEmisCount: number;
  activeSubsCount: number;
  currency: string;
  onOpenEmis: () => void;
  onOpenSubscriptions: () => void;
}

function formatCompactMoney(amount: number, currency: string): string {
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    const sym = currency.toUpperCase() === "INR" ? "₹" : `${currency.toUpperCase()} `;
    return `${sym}${lakhs >= 10 ? lakhs.toFixed(1) : lakhs.toFixed(2)}L`;
  }
  return formatCurrency(amount, currency);
}

/**
 * Calm, light Obsidian & Warm Gold financial pulse card shown ONLY when the user
 * has active EMIs or Subscriptions. Exact 1:1 Web match to Android `DashboardFinancialPulseCard`.
 */
export function DashboardFinancialPulseCard({
  monthlyEmis,
  monthlySubs,
  totalLoanRemaining,
  totalLoanOriginal,
  activeEmisCount,
  activeSubsCount,
  currency,
  onOpenEmis,
  onOpenSubscriptions,
}: DashboardFinancialPulseCardProps) {
  if (activeEmisCount === 0 && activeSubsCount === 0) return null;

  const totalMonthly = monthlyEmis + monthlySubs;
  const emiShare = totalMonthly > 0 ? Math.min(1, Math.max(0, monthlyEmis / totalMonthly)) : 0;
  const subShare = totalMonthly > 0 ? Math.min(1, Math.max(0, monthlySubs / totalMonthly)) : 0;
  const emiPct = Math.round(emiShare * 100);
  const subPct = totalMonthly > 0 ? Math.max(0, 100 - emiPct) : 0;

  const paidOffPct =
    totalLoanOriginal > 0
      ? Math.min(100, Math.max(0, Math.round(((totalLoanOriginal - totalLoanRemaining) / totalLoanOriginal) * 100)))
      : 0;
  const annualSubs = monthlySubs * 12;

  return (
    <div className="rounded-[20px] bg-[#FFFCF6] border border-[#ECE2CB] p-4 shadow-[0_6px_16px_-8px_rgba(120,53,15,0.10)] space-y-3">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-extrabold tracking-tight text-[#141210]">
          Cashflow Split
        </span>
        <div className="flex items-center gap-3">
          {activeEmisCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-[#5C4B37]">
              <span className="w-2 h-2 rounded-full bg-[#1C1917]" />
              EMI {emiPct}%
            </span>
          )}
          {activeSubsCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-[#5C4B37]">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
              Subs {subPct}%
            </span>
          )}
        </div>
      </div>

      {/* Proportional Split Bar */}
      <div className="flex h-2 w-full rounded-full overflow-hidden bg-[#F1E9D7]">
        {emiShare > 0 && (
          <div
            style={{ width: `${emiShare * 100}%` }}
            className="h-full bg-[#1C1917] transition-all duration-500"
          />
        )}
        {emiShare > 0 && subShare > 0 && <div className="w-[2px] h-full bg-[#FFFCF6] shrink-0" />}
        {subShare > 0 && (
          <div
            style={{ width: `${subShare * 100}%` }}
            className="h-full bg-gradient-to-r from-[#F59E0B] to-[#B45309] transition-all duration-500"
          />
        )}
      </div>

      {/* Footer Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
        {activeEmisCount > 0 && (
          <button
            type="button"
            onClick={onOpenEmis}
            className="group flex items-center justify-between gap-2 rounded-[14px] bg-[#FAF5E9]/70 hover:bg-[#F4ECDC] border border-[#ECE2CB]/75 px-3 py-2 text-left transition-colors cursor-pointer active:scale-[0.99]"
          >
            <div className="min-w-0">
              <p className="text-[9.5px] font-extrabold tracking-[0.08em] uppercase text-[#78654C]">
                Loan Remaining
              </p>
              <p
                suppressHydrationWarning
                className="text-[14px] font-black text-[#141210] tabular-nums leading-tight mt-0.5"
              >
                {formatCompactMoney(totalLoanRemaining, currency)}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#1C1917] text-[#FCD34D] text-[10px] font-bold">
                {paidOffPct}% paid off
              </span>
            </div>
          </button>
        )}

        {activeSubsCount > 0 && (
          <button
            type="button"
            onClick={onOpenSubscriptions}
            className="group flex items-center justify-between gap-2 rounded-[14px] bg-[#FAF5E9]/70 hover:bg-[#F4ECDC] border border-[#ECE2CB]/75 px-3 py-2 text-left transition-colors cursor-pointer active:scale-[0.99]"
          >
            <div className="min-w-0">
              <p className="text-[9.5px] font-extrabold tracking-[0.08em] uppercase text-[#78654C]">
                Annual Sub Spend
              </p>
              <p
                suppressHydrationWarning
                className="text-[14px] font-black text-[#141210] tabular-nums leading-tight mt-0.5"
              >
                {formatCompactMoney(annualSubs, currency)}
                <span className="text-[10.5px] font-semibold text-[#78654C] ml-0.5">/yr</span>
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#B45309] shrink-0 transition-transform group-hover:translate-x-0.5" />
          </button>
        )}
      </div>
    </div>
  );
}
