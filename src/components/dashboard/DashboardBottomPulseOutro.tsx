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
import { BrandLogo } from "@/components/common/BrandLogo";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface DashboardBottomPulseOutroProps {
  monthlyOutflow: number;
  currency: string;
  overdueCount: number;
  dueIn30Days: number;
  totalActiveItems: number;
  totalLoanRemaining: number;
  totalLoanOriginal: number;
  activeEmisCount: number;
  activeSubsCount: number;
  annualSubs: number;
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
 * Option A — Flagship Obsidian & Warm Gold Dashboard Outro.
 * Tightened spacing, cohesive Obsidian/Champagne/Gold swipe cards (with one dark anchor card),
 * and the official MyVello `BrandLogo` (`dashboard` theme).
 */
export function DashboardBottomPulseOutro({
  monthlyOutflow,
  currency,
  overdueCount,
  dueIn30Days,
  totalActiveItems,
  totalLoanRemaining,
  totalLoanOriginal,
  activeEmisCount,
  activeSubsCount,
  annualSubs,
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

  const paidOffPct =
    totalLoanOriginal > 0
      ? Math.min(
          100,
          Math.max(0, Math.round(((totalLoanOriginal - totalLoanRemaining) / totalLoanOriginal) * 100))
        )
      : 0;
  const hasOverdue = overdueCount > 0;

  const swipeCards = [
    {
      key: "due30",
      value: String(dueIn30Days),
      label: "Due in 30d",
      meta: dueIn30Days === 1 ? "Upcoming item" : "Upcoming items",
      icon: ClockCircleIcon,
      cardClass: "bg-gradient-to-r from-[#FBF4E6] via-[#FFFDF9] to-[#FFFFFF] border-[#E7D8BA]",
      iconBgClass: "bg-[#F3E4C4]",
      iconColorClass: "text-[#B45309]",
      valueColorClass: "text-[#141210]",
      labelColorClass: "text-[#4A3F32]",
      metaColorClass: "text-[#8C7A63]",
      shadowClass: "shadow-[0_4px_14px_-8px_rgba(120,53,15,0.22)]",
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
      cardClass: hasOverdue
        ? "bg-gradient-to-r from-[#FDF0F1] via-[#FFFAFA] to-[#FFFFFF] border-[#F0CFD3]"
        : "bg-gradient-to-r from-[#F1F7F4] via-[#FBFDFC] to-[#FFFFFF] border-[#CFE3D9]",
      iconBgClass: hasOverdue ? "bg-[#F9DDE0]" : "bg-[#D9EFE4]",
      iconColorClass: hasOverdue ? "text-[#BE123C]" : "text-[#047857]",
      valueColorClass: hasOverdue ? "text-[#9F1239]" : "text-[#065F46]",
      labelColorClass: "text-[#4A3F32]",
      metaColorClass: hasOverdue ? "text-[#BE123C]/80" : "text-[#047857]/80",
      shadowClass: hasOverdue
        ? "shadow-[0_4px_14px_-8px_rgba(190,18,60,0.20)]"
        : "shadow-[0_4px_14px_-8px_rgba(4,120,87,0.16)]",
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
            cardClass:
              "bg-gradient-to-br from-[#1C1917] via-[#24201D] to-[#12100E] border-[#3A3229]",
            iconBgClass: "bg-[#FCD34D]/15 border border-[#FCD34D]/25",
            iconColorClass: "text-[#FCD34D]",
            valueColorClass: "text-[#FDFBF7]",
            labelColorClass: "text-[#E6DCC8]",
            metaColorClass: "text-[#FCD34D]",
            shadowClass: "shadow-[0_6px_18px_-8px_rgba(20,18,16,0.45)]",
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
            cardClass: "bg-gradient-to-r from-[#F6EBD4] via-[#FEFCF6] to-[#FFFFFF] border-[#E3D1AE]",
            iconBgClass: "bg-[#EEDBB5]",
            iconColorClass: "text-[#92400E]",
            valueColorClass: "text-[#141210]",
            labelColorClass: "text-[#4A3F32]",
            metaColorClass: "text-[#8C6A2E]",
            shadowClass: "shadow-[0_4px_14px_-8px_rgba(120,53,15,0.22)]",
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
      cardClass: "bg-gradient-to-r from-[#EFECE6] via-[#FBFAF8] to-[#FFFFFF] border-[#DDD6C9]",
      iconBgClass: "bg-[#E3DDD2]",
      iconColorClass: "text-[#292524]",
      valueColorClass: "text-[#141210]",
      labelColorClass: "text-[#4A3F32]",
      metaColorClass: "text-[#786852]",
      shadowClass: "shadow-[0_4px_14px_-8px_rgba(20,18,16,0.16)]",
      onClick: undefined,
    },
  ];

  return (
    <div
      ref={ref}
      className={cn(
        "!mt-2 sm:!mt-3 pt-4 pb-2 sm:pt-5 sm:pb-4 border-t border-[#ECE2CB]/75 flex flex-col items-center text-center select-none transition-all duration-500 ease-out will-change-transform",
        revealed ? "opacity-100 scale-100 translate-y-0" : "opacity-65 scale-[0.96] translate-y-1.5"
      )}
    >
      {/* ── THIS MONTH Summary Hero ── */}
      <div className="px-4 flex flex-col items-center">
        <span className="text-[10px] font-extrabold tracking-[0.22em] uppercase text-[#8C7A63]">
          This Month
        </span>

        <div
          suppressHydrationWarning
          className="mt-1 text-[28px] sm:text-[32px] font-black tracking-tight text-[#141210] tabular-nums leading-none"
        >
          {formatCurrency(monthlyOutflow, currency)}
        </div>

        <p
          className={cn(
            "mt-1.5 text-[11px] font-semibold",
            overdueCount > 0 ? "text-[#BE123C]" : "text-[#786852]"
          )}
        >
          {statusText}
        </p>
      </div>

      {/* ── Cohesive Obsidian & Warm Gold Swiper inside Warm Gold Band ── */}
      <div className="mt-4 w-full">
        <div className="-mx-3.5 sm:mx-0 py-2.5 sm:px-2.5 sm:rounded-[18px] bg-gradient-to-r from-[#F6EFE0]/90 via-[#FAF5E9]/95 to-[#F6EFE0]/90 border-y sm:border border-[#E7DAC0]">
          <div className="flex flex-nowrap gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory px-3.5 sm:px-0.5 py-0.5 scroll-px-3.5 lg:justify-center lg:flex-wrap">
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
                    "min-w-[148px] sm:min-w-[160px] shrink-0 snap-start h-[62px] sm:h-[66px] rounded-[15px] border px-3 flex items-center gap-2.5 text-left transition-all",
                    card.cardClass,
                    card.shadowClass,
                    interactive && "cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]"
                  )}
                >
                  <span
                    className={cn(
                      "w-8.5 h-8.5 rounded-[11px] flex items-center justify-center shrink-0",
                      card.iconBgClass
                    )}
                  >
                    <Icon className={cn("w-4 h-4", card.iconColorClass)} />
                  </span>

                  <div className="min-w-0 leading-none">
                    <div
                      suppressHydrationWarning
                      className={cn(
                        "text-[15px] sm:text-[16px] font-black tabular-nums tracking-tight whitespace-nowrap",
                        card.valueColorClass
                      )}
                    >
                      {card.value}
                    </div>
                    <div
                      className={cn(
                        "mt-1 text-[10px] font-bold whitespace-nowrap",
                        card.labelColorClass
                      )}
                    >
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

      {/* ── Original MyVello BrandLogo & Tagline ── */}
      <div className="mt-5 w-full max-w-[268px] flex items-center justify-center gap-3">
        <span className="flex-1 h-px bg-[#E3D5BA]" />
        <BrandLogo
          theme="dashboard"
          href=""
          priority={false}
          className="h-[24px] sm:h-[26px] w-auto"
        />
        <span className="flex-1 h-px bg-[#E3D5BA]" />
      </div>

      <p className="mt-1.5 px-4 text-[11px] font-medium tracking-[0.02em] text-[#786852]">
        Your Life. Your Records. One Place.
      </p>
    </div>
  );
}
