"use client";

import React, { useEffect, useRef, useState } from "react";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface DashboardBottomPulseOutroProps {
  monthlyOutflow: number;
  currency: string;
  overdueCount: number;
  dueIn30Days: number;
  totalActiveItems: number;
  monthlyEmis: number;
  monthlySubs: number;
  totalLoanRemaining: number;
  totalLoanOriginal: number;
  activeEmisCount: number;
  activeSubsCount: number;
  onOpenCalendar?: () => void;
  onOpenEmis?: () => void;
  onOpenSubscriptions?: () => void;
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
 * Option A — Editorial Typography Poster at the bottom of the Dashboard.
 * Bare warm cream canvas (no boxes, no cards, no logo icon, no shadows).
 * Keeps the approved `THIS MONTH` hero and `MyVello` wordmark untouched,
 * with a whisper-clean hairline Cashflow Split + mini-dashboard ledger between them.
 */
export function DashboardBottomPulseOutro({
  monthlyOutflow,
  currency,
  overdueCount,
  dueIn30Days,
  totalActiveItems,
  monthlyEmis,
  monthlySubs,
  totalLoanRemaining,
  totalLoanOriginal,
  activeEmisCount,
  activeSubsCount,
  onOpenCalendar,
  onOpenEmis,
  onOpenSubscriptions,
}: DashboardBottomPulseOutroProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(
    () => typeof window !== "undefined" && typeof IntersectionObserver === "undefined"
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setRevealed(true);
          } else if (entry.boundingClientRect.top > 0) {
            setRevealed(false);
          }
        });
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const statusText =
    overdueCount > 0
      ? `Combined monthly outflow  •  ${overdueCount} overdue`
      : "Combined monthly outflow  •  All caught up";

  const hasCashflow = activeEmisCount > 0 || activeSubsCount > 0;
  const splitTotal = monthlyEmis + monthlySubs;
  const emiShare = splitTotal > 0 ? Math.min(1, Math.max(0, monthlyEmis / splitTotal)) : 0;
  const subShare = splitTotal > 0 ? Math.min(1, Math.max(0, monthlySubs / splitTotal)) : 0;
  const emiPct = Math.round(emiShare * 100);
  const subPct = splitTotal > 0 ? Math.max(0, 100 - emiPct) : 0;
  const paidOffPct =
    totalLoanOriginal > 0
      ? Math.min(
          100,
          Math.max(0, Math.round(((totalLoanOriginal - totalLoanRemaining) / totalLoanOriginal) * 100))
        )
      : 0;
  const annualSubs = monthlySubs * 12;

  return (
    <div
      ref={ref}
      className={cn(
        "pt-8 pb-6 sm:pt-10 sm:pb-8 px-4 flex flex-col items-center text-center select-none transition-all duration-500 ease-out will-change-transform",
        revealed ? "opacity-100 scale-100 translate-y-0" : "opacity-60 scale-[0.95] translate-y-1.5"
      )}
    >
      {/* ── Untouched THIS MONTH block ── */}
      <span className="text-[10px] font-extrabold tracking-[0.22em] uppercase text-[#8C7A63]">
        This Month
      </span>

      <div
        suppressHydrationWarning
        className="mt-1.5 text-[30px] sm:text-[34px] font-black tracking-tight text-[#141210] tabular-nums leading-none"
      >
        {formatCurrency(monthlyOutflow, currency)}
      </div>

      <p
        className={cn(
          "mt-2 text-[11.5px] font-medium",
          overdueCount > 0 ? "text-rose-700/90" : "text-[#786852]"
        )}
      >
        {statusText}
      </p>

      {/* ── Minimal Bare-Canvas Mini Dashboard & Cashflow Ledger (no boxes) ── */}
      <div className="mt-6 w-full max-w-[380px] sm:max-w-[420px]">
        {/* Cashflow Split Hairline Bar */}
        {hasCashflow && (
          <div className="pb-4">
            <div className="flex h-[6px] w-full rounded-full overflow-hidden bg-[#EFE7D6]">
              {emiShare > 0 && (
                <div
                  style={{ width: `${emiShare * 100}%` }}
                  className="h-full bg-[#1C1917] transition-all duration-500"
                />
              )}
              {emiShare > 0 && subShare > 0 && (
                <div className="w-[2px] h-full bg-[#FDFBF7] shrink-0" />
              )}
              {subShare > 0 && (
                <div
                  style={{ width: `${subShare * 100}%` }}
                  className="h-full bg-gradient-to-r from-[#F59E0B] to-[#B45309] transition-all duration-500"
                />
              )}
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] font-semibold">
              {activeEmisCount > 0 ? (
                <button
                  type="button"
                  onClick={onOpenEmis}
                  className="inline-flex items-center gap-1.5 text-[#5C4B37] hover:text-[#141210] transition-colors cursor-pointer"
                >
                  <span className="w-[6px] h-[6px] rounded-full bg-[#1C1917] shrink-0" />
                  <span>EMIs</span>
                  <span suppressHydrationWarning className="font-bold text-[#141210] tabular-nums">
                    {formatCompactMoney(monthlyEmis, currency)}
                  </span>
                  <span className="text-[#8C7A63] tabular-nums">({emiPct}%)</span>
                </button>
              ) : (
                <span />
              )}

              {activeSubsCount > 0 ? (
                <button
                  type="button"
                  onClick={onOpenSubscriptions}
                  className="inline-flex items-center gap-1.5 text-[#5C4B37] hover:text-[#B45309] transition-colors cursor-pointer"
                >
                  <span className="w-[6px] h-[6px] rounded-full bg-[#F59E0B] shrink-0" />
                  <span>Subs</span>
                  <span suppressHydrationWarning className="font-bold text-[#141210] tabular-nums">
                    {formatCompactMoney(monthlySubs, currency)}
                  </span>
                  <span className="text-[#8C7A63] tabular-nums">({subPct}%)</span>
                </button>
              ) : (
                <span />
              )}
            </div>
          </div>
        )}

        {/* Row 1: Due 30d | Overdue | Active Records */}
        <div className="grid grid-cols-3 divide-x divide-[#E6DAC0]/90 border-t border-[#E6DAC0]/90 py-3.5">
          <button
            type="button"
            onClick={onOpenCalendar}
            className="flex flex-col items-center justify-center px-2 cursor-pointer group"
          >
            <span className="text-[17px] sm:text-[18px] font-black text-[#141210] tabular-nums leading-none group-hover:text-[#B45309] transition-colors">
              {dueIn30Days}
            </span>
            <span className="mt-1.5 text-[9.5px] font-bold tracking-[0.1em] uppercase text-[#8C7A63]">
              Due in 30d
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCalendar}
            className="flex flex-col items-center justify-center px-2 cursor-pointer group"
          >
            <span
              className={cn(
                "text-[17px] sm:text-[18px] font-black tabular-nums leading-none transition-colors",
                overdueCount > 0 ? "text-rose-700" : "text-[#141210]"
              )}
            >
              {overdueCount}
            </span>
            <span className="mt-1.5 text-[9.5px] font-bold tracking-[0.1em] uppercase text-[#8C7A63]">
              Overdue
            </span>
          </button>

          <div className="flex flex-col items-center justify-center px-2">
            <span className="text-[17px] sm:text-[18px] font-black text-[#141210] tabular-nums leading-none">
              {totalActiveItems}
            </span>
            <span className="mt-1.5 text-[9.5px] font-bold tracking-[0.1em] uppercase text-[#8C7A63]">
              Active
            </span>
          </div>
        </div>

        {/* Row 2: Loan Remaining | Annual Sub Spend (only when active) */}
        {hasCashflow && (
          <div
            className={cn(
              "grid border-t border-b border-[#E6DAC0]/90 py-3.5",
              activeEmisCount > 0 && activeSubsCount > 0
                ? "grid-cols-2 divide-x divide-[#E6DAC0]/90"
                : "grid-cols-1"
            )}
          >
            {activeEmisCount > 0 && (
              <button
                type="button"
                onClick={onOpenEmis}
                className="flex flex-col items-center justify-center px-3 cursor-pointer group"
              >
                <span className="text-[9.5px] font-bold tracking-[0.1em] uppercase text-[#8C7A63]">
                  Loan Remaining
                </span>
                <span
                  suppressHydrationWarning
                  className="mt-1 text-[16px] sm:text-[17px] font-black text-[#141210] tabular-nums leading-none group-hover:text-[#B45309] transition-colors"
                >
                  {formatCompactMoney(totalLoanRemaining, currency)}
                </span>
                <span className="mt-1 text-[10.5px] font-semibold text-[#B45309] tabular-nums">
                  {paidOffPct}% paid off
                </span>
              </button>
            )}

            {activeSubsCount > 0 && (
              <button
                type="button"
                onClick={onOpenSubscriptions}
                className="flex flex-col items-center justify-center px-3 cursor-pointer group"
              >
                <span className="text-[9.5px] font-bold tracking-[0.1em] uppercase text-[#8C7A63]">
                  Annual Sub Spend
                </span>
                <span
                  suppressHydrationWarning
                  className="mt-1 text-[16px] sm:text-[17px] font-black text-[#141210] tabular-nums leading-none group-hover:text-[#B45309] transition-colors"
                >
                  {formatCompactMoney(annualSubs, currency)}
                </span>
                <span className="mt-1 text-[10.5px] font-semibold text-[#786852]">
                  projected / yr
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Untouched MyVello wordmark & tagline ── */}
      <div className="mt-7 w-full max-w-[260px] flex items-center justify-center gap-3.5">
        <span className="flex-1 h-px bg-[#DFD2B8]" />
        <span className="text-[19px] font-black tracking-[-0.02em] leading-none text-[#141210]">
          My<span className="text-[#B45309]">V</span>ello
        </span>
        <span className="flex-1 h-px bg-[#DFD2B8]" />
      </div>

      <p className="mt-2 text-[11.5px] font-medium tracking-[0.02em] text-[#786852]">
        Your Life. Your Records. One Place.
      </p>
    </div>
  );
}
