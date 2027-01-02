"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ClockCircleIcon,
  DangerCircleIcon,
  CheckCircleIcon,
  LayersIcon,
  WalletMoneyIcon,
  RefreshIcon,
} from "@solar-icons/react/linear";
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
 * - Keeps the approved `THIS MONTH` hero and `MyVello` wordmark untouched.
 * - Uses a taller, wider, stylish pastel-gradient horizontal swiper (no `Monthly Outflow` duplicate)
 *   right below the bare-cream Cashflow Split hairline bar.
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
  const hasOverdue = overdueCount > 0;

  const swipeCards = [
    {
      key: "due30",
      value: String(dueIn30Days),
      label: "Due in 30d",
      meta: dueIn30Days === 1 ? "Upcoming item" : "Upcoming items",
      icon: ClockCircleIcon,
      gradientClass: "bg-gradient-to-r from-[#FCDDE3] via-[#FFF6F8] to-[#FFFFFF]",
      borderClass: "border-[#F4CCD4]",
      iconBgClass: "bg-[#FBD1DA]/85",
      iconColorClass: "text-[#E11D48]",
      valueColorClass: "text-[#9F1239]",
      metaColorClass: "text-[#BE123C]/75",
      onClick: onOpenCalendar,
    },
    {
      key: "overdue",
      value: hasOverdue ? String(overdueCount) : "Clear",
      label: hasOverdue
        ? overdueCount === 1
          ? "Overdue Item"
          : "Overdue Items"
        : "Zero Overdue",
      meta: hasOverdue ? "Needs review" : "All caught up",
      icon: hasOverdue ? DangerCircleIcon : CheckCircleIcon,
      gradientClass: hasOverdue
        ? "bg-gradient-to-r from-[#FEF0CF] via-[#FFF9EE] to-[#FFFFFF]"
        : "bg-gradient-to-r from-[#DCF7EA] via-[#F4FCF8] to-[#FFFFFF]",
      borderClass: hasOverdue ? "border-[#F6E2B8]" : "border-[#C4EBD8]",
      iconBgClass: hasOverdue ? "bg-[#FDE6B2]/85" : "bg-[#C6F2DC]/85",
      iconColorClass: hasOverdue ? "text-[#D97706]" : "text-[#059669]",
      valueColorClass: hasOverdue ? "text-[#B45309]" : "text-[#065F46]",
      metaColorClass: hasOverdue ? "text-[#B45309]/75" : "text-[#059669]/80",
      onClick: onOpenCalendar,
    },
    ...(activeEmisCount > 0
      ? [
          {
            key: "loan-remaining",
            value: formatCompactMoney(totalLoanRemaining, currency),
            label: "Loan Remaining",
            meta: `${paidOffPct}% paid off`,
            icon: WalletMoneyIcon,
            gradientClass: "bg-gradient-to-r from-[#E6F4EE] via-[#F5FBF8] to-[#FFFFFF]",
            borderClass: "border-[#C9E6D8]",
            iconBgClass: "bg-[#CEEFE0]/85",
            iconColorClass: "text-[#047857]",
            valueColorClass: "text-[#064E3B]",
            metaColorClass: "text-[#047857]/80",
            onClick: onOpenEmis,
          },
        ]
      : []),
    ...(activeSubsCount > 0
      ? [
          {
            key: "annual-subs",
            value: formatCompactMoney(annualSubs, currency),
            label: "Annual Sub Spend",
            meta: "Projected / yr",
            icon: RefreshIcon,
            gradientClass: "bg-gradient-to-r from-[#EAE7FA] via-[#F7F5FD] to-[#FFFFFF]",
            borderClass: "border-[#DFDAF6]",
            iconBgClass: "bg-[#E0D9F8]/85",
            iconColorClass: "text-[#6D28D9]",
            valueColorClass: "text-[#1E1042]",
            metaColorClass: "text-[#6D28D9]/75",
            onClick: onOpenSubscriptions,
          },
        ]
      : []),
    {
      key: "total",
      value: String(totalActiveItems),
      label: "Active Records",
      meta: "All 4 modules",
      icon: LayersIcon,
      gradientClass: "bg-gradient-to-r from-[#F3EBD8] via-[#FCF9F2] to-[#FFFFFF]",
      borderClass: "border-[#E6DFCE]",
      iconBgClass: "bg-[#EFE2C6]/85",
      iconColorClass: "text-[#B45309]",
      valueColorClass: "text-[#141210]",
      metaColorClass: "text-[#8C7A63]",
      onClick: undefined,
    },
  ];

  return (
    <div
      ref={ref}
      className={cn(
        "pt-8 pb-6 sm:pt-10 sm:pb-8 flex flex-col items-center text-center select-none transition-all duration-500 ease-out will-change-transform",
        revealed ? "opacity-100 scale-100 translate-y-0" : "opacity-60 scale-[0.95] translate-y-1.5"
      )}
    >
      {/* ── Untouched THIS MONTH block ── */}
      <div className="px-4 flex flex-col items-center">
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
      </div>

      {/* ── Cashflow Split Hairline Bar ── */}
      {hasCashflow && (
        <div className="mt-6 px-4 w-full max-w-[380px] sm:max-w-[420px]">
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

      {/* ── Stylish Pastel-Gradient Horizontal Swiper inside Warm Gold Band ── */}
      <div className="mt-5 w-full">
        <div className="-mx-3.5 px-3.5 py-3 sm:mx-0 sm:px-3.5 sm:rounded-[18px] bg-gradient-to-r from-[#F6EFE0]/85 via-[#FAF5E9]/90 to-[#F6EFE0]/85 border-y sm:border border-[#ECE2CB]/85">
          <div className="flex flex-nowrap gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3.5 px-3.5 scroll-px-3.5 sm:mx-0 sm:px-0 py-0.5 lg:justify-center lg:flex-wrap">
            {swipeCards.map((card) => {
              const Icon = card.icon;
              const interactive = Boolean(card.onClick);
              return (
                <div
                  key={card.key}
                  role={interactive ? "button" : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  onClick={card.onClick}
                  onKeyDown={(e) => {
                    if (interactive && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      card.onClick?.();
                    }
                  }}
                  className={cn(
                    "min-w-[152px] sm:min-w-[164px] shrink-0 snap-start h-[68px] sm:h-[74px] rounded-[18px] border px-3.5 flex items-center gap-3 text-left shadow-[0_6px_18px_-10px_rgba(20,18,16,0.16)] transition-all",
                    card.gradientClass,
                    card.borderClass,
                    interactive && "cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]"
                  )}
                >
                  <span
                    className={cn(
                      "w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0",
                      card.iconBgClass
                    )}
                  >
                    <Icon className={cn("w-4.5 h-4.5", card.iconColorClass)} />
                  </span>

                  <div className="min-w-0 leading-tight">
                    <div
                      suppressHydrationWarning
                      className={cn(
                        "text-[15.5px] sm:text-[16.5px] font-black tabular-nums tracking-tight whitespace-nowrap",
                        card.valueColorClass
                      )}
                    >
                      {card.value}
                    </div>
                    <div className="mt-0.5 text-[10.5px] font-bold text-[#4A3F32] whitespace-nowrap">
                      {card.label}
                    </div>
                    <div
                      className={cn(
                        "mt-0.5 text-[9.5px] font-semibold whitespace-nowrap",
                        card.metaColorClass
                      )}
                    >
                      {card.meta}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Untouched MyVello wordmark & tagline ── */}
      <div className="mt-7 w-full max-w-[260px] flex items-center justify-center gap-3.5">
        <span className="flex-1 h-px bg-[#DFD2B8]" />
        <span className="text-[19px] font-black tracking-[-0.02em] leading-none text-[#141210]">
          My<span className="text-[#B45309]">V</span>ello
        </span>
        <span className="flex-1 h-px bg-[#DFD2B8]" />
      </div>

      <p className="mt-2 px-4 text-[11.5px] font-medium tracking-[0.02em] text-[#786852]">
        Your Life. Your Records. One Place.
      </p>
    </div>
  );
}
