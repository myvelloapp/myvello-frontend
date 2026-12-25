"use client";

import React, { useState, useEffect, useRef } from "react";
import { Calendar } from "@/components/icons/SolarIcons";
import { WalletMoneyIcon, CheckCircleIcon } from "@solar-icons/react/linear";
import { formatCurrency } from "@/lib/formatters";
import { useAuth } from "@/modules/authentication/AuthContext";
import { cn } from "@/lib/utils";

function useCountUpOnMount(target: number, enabled: boolean, duration = 650): number {
  const [displayValue, setDisplayValue] = useState<number>(target);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    if (hasPlayedRef.current) {
      setDisplayValue(target);
      return;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || target === 0) {
      hasPlayedRef.current = true;
      setDisplayValue(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease-out quart for snappy deceleration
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

export interface StatCardRowProps {
  stats?: {
    activeEmis: number;
    monthlyEmi: number;
    totalOutstanding: number;
    paidEmis: number;
  };
  isLoading?: boolean;
  /** Optional mobile horizontal bleed classes matching parent padding (defaults to px-3.5) */
  mobileBleedClassName?: string;
}

export function StatCardRow({
  stats,
  isLoading,
  mobileBleedClassName = "-mx-3.5 px-3.5 scroll-px-3.5",
}: StatCardRowProps) {
  const { user } = useAuth();
  const currency = user?.preferred_currency || "INR";
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{ isDown: boolean; startX: number; scrollLeft: number }>({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
  });

  // Enable smooth mouse drag-to-swipe alongside native touch swipe on mobile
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
    activeEmis: 0,
    monthlyEmi: 0,
    totalOutstanding: 0,
    paidEmis: 0,
  };

  const hasData = Boolean(stats) && !isLoading;
  const animatedMonthly = useCountUpOnMount(currentStats.monthlyEmi, hasData, 650);
  const animatedOutstanding = useCountUpOnMount(currentStats.totalOutstanding, hasData, 700);
  const animatedPaid = useCountUpOnMount(currentStats.paidEmis, hasData, 580);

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
              card: "bg-gradient-to-r from-[#E0F2FE]/80 via-[#FFFFFF] to-[#FFFFFF] border-sky-200/80",
              icon: "bg-sky-100/90",
              bar: "bg-sky-300/60",
              sub: "bg-sky-100/80",
            },
            {
              card: "bg-gradient-to-r from-[#FFE4E6]/80 via-[#FFFFFF] to-[#FFFFFF] border-rose-200/80",
              icon: "bg-rose-100/90",
              bar: "bg-rose-300/60",
              sub: "bg-rose-100/80",
            },
            {
              card: "bg-gradient-to-r from-[#DCF7EA]/85 via-[#FFFFFF] to-[#FFFFFF] border-emerald-200/80",
              icon: "bg-emerald-100/90",
              bar: "bg-emerald-300/60",
              sub: "bg-emerald-100/80",
            },
          ].map((t, i) => (
            <div
              key={i}
              className={cn(
                "shrink-0 w-[calc((100%-6px)/2.5)] snap-start last:snap-end sm:w-auto sm:shrink rounded-[16px] px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-[0_2px_18px_-4px_rgba(2,54,27,0.08)] border flex items-center gap-2 sm:gap-3 animate-pulse min-h-[62px] sm:min-h-[76px]",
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
      label: "Monthly EMI",
      value: formatCurrency(animatedMonthly, currency),
      icon: Calendar,
      iconBg: "bg-sky-50 text-sky-500 border border-sky-100",
    },
    {
      label: "Outstanding",
      value: formatCurrency(animatedOutstanding, currency),
      icon: WalletMoneyIcon,
      iconBg: "bg-rose-50 text-rose-500 border border-rose-100",
    },
    {
      label: "Paid EMIs",
      value: animatedPaid,
      icon: CheckCircleIcon,
      iconBg: "bg-emerald-50 text-emerald-600 border border-emerald-200/80",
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
              className="animate-emi-stat-in shrink-0 w-[calc((100%-6px)/2.5)] snap-start last:snap-end sm:w-auto sm:shrink bg-white/95 backdrop-blur-xs rounded-[14px] sm:rounded-[18px] px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-[0_2px_18px_-4px_rgba(2,54,27,0.07)] border border-emerald-100/90 transition-all duration-200 hover:shadow-md hover:border-emerald-200/90 flex items-center gap-2 sm:gap-3 min-w-0 min-h-[62px] sm:min-h-[76px] select-none"
            >
              <div
                className={`w-7 h-7 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 ${c.iconBg}`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-5 sm:h-5" strokeWidth={1.75} />
              </div>

              <div className="min-w-0 flex-1">
                <span
                  suppressHydrationWarning
                  className="text-[13px] sm:text-lg xl:text-xl font-black text-[#02361B] tracking-tight block truncate leading-tight"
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
