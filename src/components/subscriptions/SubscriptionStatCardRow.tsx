"use client";

import React, { useState, useEffect, useRef } from "react";
import { Calendar } from "@/components/icons/SolarIcons";
import { WalletMoneyIcon, LayersIcon } from "@solar-icons/react/linear";
import { formatCurrency } from "@/lib/formatters";
import { useAuth } from "@/modules/authentication/AuthContext";
import { cn } from "@/lib/utils";

function useCountUpOnMount(target: number, enabled: boolean, duration = 650): number {
  const [displayValue, setDisplayValue] = useState<number>(target);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    if (hasPlayedRef.current) {
      const raf = requestAnimationFrame(() => setDisplayValue(target));
      return () => cancelAnimationFrame(raf);
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || target === 0) {
      hasPlayedRef.current = true;
      const raf = requestAnimationFrame(() => setDisplayValue(target));
      return () => cancelAnimationFrame(raf);
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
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

export interface SubscriptionStatCardRowProps {
  stats?: {
    monthlySpend: number;
    annualSpend: number;
    activeCount: number;
    hasMultiCurrency?: boolean;
  };
  isLoading?: boolean;
  mobileBleedClassName?: string;
}

export function SubscriptionStatCardRow({
  stats,
  isLoading,
  mobileBleedClassName = "-mx-3.5 px-3.5 scroll-px-3.5",
}: SubscriptionStatCardRowProps) {
  const { user } = useAuth();
  const currency = user?.preferred_currency || "INR";
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{ isDown: boolean; startX: number; scrollLeft: number }>({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !scrollerRef.current) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      scrollLeft: scrollerRef.current.scrollLeft,
    };
    scrollerRef.current.style.scrollSnapType = "none";
    scrollerRef.current.style.scrollBehavior = "auto";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDown || !scrollerRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    scrollerRef.current.scrollLeft = dragStateRef.current.scrollLeft - dx;
  };

  const endMouseDrag = () => {
    if (!dragStateRef.current.isDown || !scrollerRef.current) return;
    dragStateRef.current.isDown = false;
    scrollerRef.current.style.scrollSnapType = "";
    scrollerRef.current.style.scrollBehavior = "";
  };

  const currentStats = stats || {
    monthlySpend: 0,
    annualSpend: 0,
    activeCount: 0,
    hasMultiCurrency: false,
  };
  const showFxTag = Boolean(currentStats.hasMultiCurrency);

  const hasData = Boolean(stats) && !isLoading;
  const animatedMonthly = useCountUpOnMount(currentStats.monthlySpend, hasData, 650);
  const animatedAnnual = useCountUpOnMount(currentStats.annualSpend, hasData, 700);
  const animatedActive = useCountUpOnMount(currentStats.activeCount, hasData, 580);

  if (isLoading) {
    return (
      <div className="w-full">
        <div
          className={cn(
            "flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-2.5 py-2 -my-2",
            mobileBleedClassName,
            "sm:mx-0 sm:px-0 sm:py-0 sm:my-0 sm:grid sm:grid-cols-3 sm:gap-3.5 sm:overflow-visible"
          )}
        >
          {[
            {
              card: "bg-gradient-to-r from-[#EFE7FE]/85 via-[#FFFFFF] to-[#FFFFFF] border-violet-200/80",
              icon: "bg-violet-200/75",
              bar: "bg-violet-300/65",
              sub: "bg-violet-100/90",
            },
            {
              card: "bg-gradient-to-r from-[#E0E7FF]/80 via-[#FFFFFF] to-[#FFFFFF] border-indigo-200/80",
              icon: "bg-indigo-200/70",
              bar: "bg-indigo-300/60",
              sub: "bg-indigo-100/90",
            },
            {
              card: "bg-gradient-to-r from-[#DCF7EA]/80 via-[#FFFFFF] to-[#FFFFFF] border-emerald-200/80",
              icon: "bg-emerald-100/90",
              bar: "bg-emerald-300/60",
              sub: "bg-emerald-100/80",
            },
          ].map((t, i) => (
            <div
              key={i}
              className={cn(
                "shrink-0 w-[calc((100%-6px)/2.5)] snap-start last:snap-end sm:w-auto sm:shrink rounded-[16px] px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-[0_4px_20px_-4px_rgba(46,16,101,0.08)] border flex items-center gap-2 sm:gap-3 animate-pulse min-h-[62px] sm:min-h-[76px]",
                t.card
              )}
            >
              <div className={cn("w-7 h-7 sm:w-10 sm:h-10 rounded-full shrink-0", t.icon)} />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className={cn("h-3.5 sm:h-5 rounded-md w-14 sm:w-20", t.bar)} />
                <div className={cn("h-2.5 rounded-md w-12 sm:w-16", t.sub)} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: showFxTag ? `Monthly Spend (≈ ${currency})` : "Monthly Spend",
      value: formatCurrency(animatedMonthly, currency),
      icon: Calendar,
      iconBg: "bg-violet-50 text-violet-600 border border-violet-200/80",
    },
    {
      label: showFxTag ? `Annual Projected (≈ ${currency})` : "Annual Projected",
      value: formatCurrency(animatedAnnual, currency),
      icon: WalletMoneyIcon,
      iconBg: "bg-rose-50 text-rose-500 border border-rose-100",
    },
    {
      label: "Active",
      value: animatedActive,
      icon: LayersIcon,
      iconBg: "bg-indigo-50 text-indigo-600 border border-indigo-200/80",
    },
  ];

  return (
    <div className="w-full">
      <div
        ref={scrollerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endMouseDrag}
        onPointerCancel={endMouseDrag}
        onPointerLeave={endMouseDrag}
        className={cn(
          "flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar gap-2.5 py-2 -my-2 cursor-grab active:cursor-grabbing",
          mobileBleedClassName,
          "sm:mx-0 sm:px-0 sm:py-0 sm:my-0 sm:grid sm:grid-cols-3 sm:gap-3.5 sm:overflow-visible sm:cursor-default"
        )}
      >
        {cards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              style={{ animationDelay: `${idx * 75}ms` }}
              className="animate-emi-stat-in shrink-0 w-[calc((100%-6px)/2.5)] snap-start last:snap-end sm:w-auto sm:shrink bg-white/95 backdrop-blur-xs rounded-[14px] sm:rounded-[18px] px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-[0_4px_20px_-4px_rgba(46,16,101,0.07)] border border-violet-100/85 transition-all duration-200 hover:shadow-md flex items-center gap-2 sm:gap-3 min-w-0 min-h-[62px] sm:min-h-[76px] select-none"
            >
              <div
                className={cn(
                  "w-7 h-7 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0",
                  c.iconBg
                )}
              >
                <Icon className="w-3.5 h-3.5 sm:w-5 sm:h-5" strokeWidth={1.75} />
              </div>

              <div className="min-w-0 flex-1">
                <span
                  suppressHydrationWarning
                  className="text-[13px] sm:text-lg xl:text-xl font-black text-[#1E1042] tracking-tight block truncate leading-tight"
                >
                  {c.value}
                </span>
                <span className="text-[10.5px] sm:text-xs font-semibold text-slate-400 block truncate mt-0.5">
                  {c.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
