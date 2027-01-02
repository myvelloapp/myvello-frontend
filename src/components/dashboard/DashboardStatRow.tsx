"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  WalletMoneyIcon,
  ClockCircleIcon,
  DangerCircleIcon,
  LayersIcon,
  CheckCircleIcon,
  RefreshIcon,
} from "@solar-icons/react/linear";
import { ChevronLeft, ChevronRight } from "@/components/icons/SolarIcons";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

function useCountUpOnMount(target: number, enabled: boolean, duration = 620): number {
  const [displayValue, setDisplayValue] = useState<number>(target);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    if (hasPlayedRef.current || target === 0) {
      hasPlayedRef.current = true;
      setDisplayValue(target);
      return;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      hasPlayedRef.current = true;
      const raf = requestAnimationFrame(() => setDisplayValue(target));
      return () => cancelAnimationFrame(raf);
    }

    let rafId = 0;
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      setDisplayValue(Math.round(target * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        hasPlayedRef.current = true;
        setDisplayValue(target);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, enabled, duration]);

  return displayValue;
}

export interface DashboardMiniStats {
  monthlyOutflow: number;
  dueIn30Days: number;
  overdueCount: number;
  totalActiveItems: number;
}

interface DashboardStatRowProps {
  stats: DashboardMiniStats;
  currency: string;
  isLoading?: boolean;
  onOpenDueCalendar?: () => void;
  loanRemaining?: number;
  loanPaidOffPct?: number;
  annualSubSpend?: number;
  activeEmisCount?: number;
  activeSubsCount?: number;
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
 * Compact PhonePe-style horizontal pill swiper on mobile, and clean desktop KPI card grid.
 */
export function DashboardStatRow({
  stats,
  currency,
  isLoading = false,
  onOpenDueCalendar,
  loanRemaining = 0,
  loanPaidOffPct = 0,
  annualSubSpend = 0,
  activeEmisCount = 0,
  activeSubsCount = 0,
  onOpenEmis,
  onOpenSubscriptions,
}: DashboardStatRowProps) {
  const animatedOutflow = useCountUpOnMount(
    Math.round(stats.monthlyOutflow),
    !isLoading
  );
  const animatedDue30 = useCountUpOnMount(stats.dueIn30Days, !isLoading);
  const animatedOverdue = useCountUpOnMount(stats.overdueCount, !isLoading);
  const animatedTotal = useCountUpOnMount(stats.totalActiveItems, !isLoading);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const raf = window.requestAnimationFrame(updateScrollState);
    el.addEventListener("scroll", updateScrollState, { passive: true });
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScrollState)
        : null;
    ro?.observe(el);
    window.addEventListener("resize", updateScrollState);
    return () => {
      window.cancelAnimationFrame(raf);
      el.removeEventListener("scroll", updateScrollState);
      ro?.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState, isLoading, activeEmisCount, activeSubsCount]);

  const scrollByDirection = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  if (isLoading) {
    const skeletonThemes = [
      {
        card: "bg-gradient-to-r from-[#F3EBD8] via-[#FFFFFF] to-[#FFFFFF] border-[#E6DFCE]",
        icon: "bg-[#EFE2C6]/90",
        bar: "bg-[#E2D3B2]",
        sub: "bg-[#EFE7D6]",
      },
      {
        card: "bg-gradient-to-r from-[#FCDDE3] via-[#FFFFFF] to-[#FFFFFF] border-[#F4CCD4]",
        icon: "bg-[#FBD1DA]/90",
        bar: "bg-[#F2B7C4]",
        sub: "bg-[#F8DCE2]",
      },
      {
        card: "bg-gradient-to-r from-[#FEF0CF] via-[#FFFFFF] to-[#FFFFFF] border-[#F6E2B8]",
        icon: "bg-[#FDE6B2]/90",
        bar: "bg-[#F2D18C]",
        sub: "bg-[#F9E8C4]",
      },
      {
        card: "bg-gradient-to-r from-[#EAE7FA] via-[#FFFFFF] to-[#FFFFFF] border-[#DFDAF6]",
        icon: "bg-[#E0D9F8]/90",
        bar: "bg-[#CBC1F0]",
        sub: "bg-[#E5E0F7]",
      },
    ];
    return (
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pt-1 pb-3 -mt-1 -mb-2 lg:grid lg:grid-cols-4 lg:gap-3.5 lg:overflow-visible lg:py-0 lg:m-0">
        {skeletonThemes.map((t, i) => (
          <div
            key={i}
            className={cn(
              "w-40 shrink-0 h-[36px] lg:w-full lg:h-[76px] rounded-[11px] lg:rounded-[18px] border px-2.5 lg:px-4 flex items-center gap-2 lg:gap-3.5 animate-pulse shadow-[0_3px_10px_-6px_rgba(20,18,16,0.12)] lg:shadow-[0_6px_20px_-10px_rgba(20,18,16,0.14)]",
              t.card
            )}
          >
            <div className={cn("w-5 h-5 lg:w-11 lg:h-11 rounded-full lg:rounded-[14px] shrink-0", t.icon)} />
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className={cn("h-3 lg:h-4 w-20 rounded-md", t.bar)} />
              <div className={cn("hidden lg:block h-2.5 w-24 rounded-md", t.sub)} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const hasOverdue = stats.overdueCount > 0;

  const pills = [
    {
      key: "outflow",
      textPrefix: formatCurrency(animatedOutflow, currency),
      textSuffix: "Monthly Outflow",
      icon: WalletMoneyIcon,
      gradientClass: "bg-gradient-to-r from-[#F3EBD8] via-[#FFFFFF] to-[#FFFFFF]",
      borderClass: "border-[#E6DFCE]",
      iconColorClass: "text-[#B45309]",
      iconBgClass: "lg:bg-[#EFE2C6]/80",
      accentTextClass: "text-[#141210]",
      onClick: undefined,
    },
    {
      key: "due30",
      textPrefix: String(animatedDue30),
      textSuffix: "Due in 30d",
      icon: ClockCircleIcon,
      gradientClass: "bg-gradient-to-r from-[#FCDDE3] via-[#FFFFFF] to-[#FFFFFF]",
      borderClass: "border-[#F4CCD4]",
      iconColorClass: "text-[#E11D48]",
      iconBgClass: "lg:bg-[#FBD1DA]/80",
      accentTextClass: "text-[#9F1239]",
      onClick: onOpenDueCalendar,
    },
    {
      key: "overdue",
      textPrefix: hasOverdue ? String(animatedOverdue) : "All Clear",
      textSuffix: hasOverdue
        ? animatedOverdue === 1
          ? "Overdue Item"
          : "Overdue Items"
        : "• Zero Overdue",
      icon: hasOverdue ? DangerCircleIcon : CheckCircleIcon,
      gradientClass: hasOverdue
        ? "bg-gradient-to-r from-[#FEF0CF] via-[#FFFFFF] to-[#FFFFFF]"
        : "bg-gradient-to-r from-[#DCF7EA] via-[#FFFFFF] to-[#FFFFFF]",
      borderClass: hasOverdue ? "border-[#F6E2B8]" : "border-[#C4EBD8]",
      iconColorClass: hasOverdue ? "text-[#D97706]" : "text-[#059669]",
      iconBgClass: hasOverdue ? "lg:bg-[#FDE6B2]/80" : "lg:bg-[#C6F2DC]/80",
      accentTextClass: hasOverdue ? "text-[#B45309]" : "text-[#065F46]",
      onClick: onOpenDueCalendar,
    },
    {
      key: "total",
      textPrefix: String(animatedTotal),
      textSuffix: "Active Records",
      icon: LayersIcon,
      gradientClass: "bg-gradient-to-r from-[#EAE7FA] via-[#FFFFFF] to-[#FFFFFF]",
      borderClass: "border-[#DFDAF6]",
      iconColorClass: "text-[#6D28D9]",
      iconBgClass: "lg:bg-[#E0D9F8]/80",
      accentTextClass: "text-[#141210]",
      onClick: undefined,
    },
    ...(activeEmisCount > 0
      ? [
          {
            key: "loan-remaining",
            textPrefix: formatCompactMoney(loanRemaining, currency),
            textSuffix: `Loan Remaining • ${loanPaidOffPct}% paid`,
            icon: WalletMoneyIcon,
            gradientClass:
              "bg-gradient-to-br from-[#1C1917] via-[#24201D] to-[#12100E]",
            borderClass: "border-[#3A3229]",
            iconColorClass: "text-[#FCD34D]",
            iconBgClass: "lg:bg-[#FCD34D]/15 lg:border lg:border-[#FCD34D]/25",
            accentTextClass: "text-[#FDFBF7]",
            suffixTextClass: "lg:text-[#FCD34D]/90",
            onClick: onOpenEmis,
          },
        ]
      : []),
    ...(activeSubsCount > 0
      ? [
          {
            key: "annual-subs",
            textPrefix: formatCompactMoney(annualSubSpend, currency),
            textSuffix: "Annual Sub Spend • /yr",
            icon: RefreshIcon,
            gradientClass:
              "bg-gradient-to-r from-[#F6EBD4] via-[#FEFCF6] to-[#FFFFFF]",
            borderClass: "border-[#E3D1AE]",
            iconColorClass: "text-[#92400E]",
            iconBgClass: "lg:bg-[#EEDBB5]/85",
            accentTextClass: "text-[#141210]",
            suffixTextClass: "lg:text-[#8C6A2E]",
            onClick: onOpenSubscriptions,
          },
        ]
      : []),
  ];

  return (
    <div className="relative">
      {/* Desktop Left Edge Fade + Floating Arrow (matching Garage Management) */}
      {canScrollLeft && (
        <div
          aria-hidden="true"
          className="hidden lg:block absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#FDFBF7] to-transparent pointer-events-none z-10"
        />
      )}
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByDirection("left")}
          aria-label="Scroll left"
          title="Previous"
          className="hidden lg:flex absolute left-1.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-[#FAF9F7] border border-[#E7E5E0] hover:border-[#D8D1C4] text-[#141210] shadow-[0_8px_22px_-4px_rgba(20,18,16,0.22)] items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-95 backdrop-blur-xs"
        >
          <ChevronLeft className="w-4.5 h-4.5 stroke-[2.5]" />
        </button>
      )}

      {/* Desktop Right Edge Fade + Floating Arrow (matching Garage Management) */}
      {canScrollRight && (
        <div
          aria-hidden="true"
          className="hidden lg:block absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#FDFBF7] to-transparent pointer-events-none z-10"
        />
      )}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByDirection("right")}
          aria-label="Scroll right"
          title="Next"
          className="hidden lg:flex absolute right-1.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-[#FAF9F7] border border-[#E7E5E0] hover:border-[#D8D1C4] text-[#141210] shadow-[0_8px_22px_-4px_rgba(20,18,16,0.22)] items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-95 backdrop-blur-xs"
        >
          <ChevronRight className="w-4.5 h-4.5 stroke-[2.5]" />
        </button>
      )}

      <div
        ref={scrollRef}
        className="flex flex-nowrap gap-2 lg:gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3.5 px-3.5 scroll-px-3.5 sm:mx-0 sm:px-0 pt-1 pb-3 -mt-1 -mb-2 lg:py-1.5 lg:m-0"
      >
        {pills.map((pill, idx) => {
          const Icon = pill.icon;
          const interactive = Boolean(pill.onClick);
          return (
            <div
              key={pill.key}
              role={interactive ? "button" : undefined}
              tabIndex={interactive ? 0 : undefined}
              onClick={pill.onClick}
              onKeyDown={(e) => {
                if (interactive && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  pill.onClick?.();
                }
              }}
              style={{ animationDelay: `${idx * 45}ms` }}
              className={cn(
                "w-fit shrink-0 whitespace-nowrap snap-start h-[36px] rounded-[11px] border px-2.5 shadow-[0_3px_10px_-6px_rgba(20,18,16,0.14)] flex items-center gap-1.5 animate-emi-stat-in",
                "lg:w-[258px] lg:h-[76px] lg:rounded-[18px] lg:px-4 lg:gap-3.5 lg:shadow-[0_6px_20px_-10px_rgba(20,18,16,0.18)] lg:hover:-translate-y-0.5 lg:hover:shadow-[0_12px_26px_-12px_rgba(20,18,16,0.22)] lg:transition-all",
                pill.gradientClass,
                pill.borderClass,
                interactive &&
                  "cursor-pointer active:scale-[0.98] hover:shadow-[0_6px_14px_-6px_rgba(20,18,16,0.18)] transition-all touch-manipulation"
              )}
            >
              <div
                className={cn(
                  "shrink-0 flex items-center justify-center lg:w-11 lg:h-11 lg:rounded-[14px]",
                  pill.iconColorClass,
                  pill.iconBgClass
                )}
              >
                <Icon className="w-[15px] h-[15px] lg:w-[20px] lg:h-[20px]" strokeWidth={1.75} />
              </div>

              <div className="flex items-center lg:flex-col lg:items-start lg:gap-0.5 min-w-0">
                <span
                  suppressHydrationWarning
                  className={cn(
                    "text-[11.5px] lg:text-[20px] font-black tabular-nums leading-none lg:leading-tight mr-1 lg:mr-0 tracking-tight truncate",
                    pill.accentTextClass
                  )}
                >
                  {pill.textPrefix}
                </span>
                <span
                  className={cn(
                    "text-[11.5px] lg:text-[11.5px] font-semibold leading-none lg:leading-tight whitespace-nowrap truncate",
                    "suffixTextClass" in pill && pill.suffixTextClass
                      ? pill.suffixTextClass
                      : "text-[#1C1917]/85 lg:text-[#57534E]"
                  )}
                >
                  {pill.textSuffix}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
