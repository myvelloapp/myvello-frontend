"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CarIcon,
  ClockCircleIcon,
  DeliveryIcon,
} from "@solar-icons/react/linear";
import type { VehicleStats } from "@/types/vehicle";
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
      setDisplayValue(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Ease-out quart matching EMI Management StatCardRow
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

interface VehicleStatCardRowProps {
  stats?: VehicleStats | null;
  currency?: string;
  isLoading?: boolean;
  mobileBleedClassName?: string;
}

export function VehicleStatCardRow({
  stats,
  isLoading = false,
  mobileBleedClassName = "-mx-3.5 px-3.5 scroll-px-3.5",
}: VehicleStatCardRowProps) {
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

  const hasData = Boolean(stats) && !isLoading;
  const totalCount = useCountUpOnMount(stats?.total_count ?? 0, hasData, 580);
  const attentionCount = useCountUpOnMount(stats?.attention_count ?? 0, hasData, 620);
  const commercialCount = useCountUpOnMount(stats?.commercial_count ?? 0, hasData, 640);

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
              card: "bg-gradient-to-r from-[#FCEEF1]/90 via-[#FFFFFF] to-[#FFFFFF] border-[#F2CFD7]",
              icon: "bg-[#F5D5DC]",
              bar: "bg-[#881337]/25",
              sub: "bg-[#FCEEF1]",
            },
            {
              card: "bg-gradient-to-r from-[#FEF0CF]/85 via-[#FFFFFF] to-[#FFFFFF] border-amber-200/80",
              icon: "bg-amber-200/75",
              bar: "bg-amber-400/45",
              sub: "bg-amber-100/90",
            },
            {
              card: "bg-gradient-to-r from-[#E0F2FE]/80 via-[#FFFFFF] to-[#FFFFFF] border-sky-200/80",
              icon: "bg-sky-100/90",
              bar: "bg-sky-300/60",
              sub: "bg-sky-100/80",
            },
          ].map((t, i) => (
            <div
              key={i}
              className={cn(
                "shrink-0 w-[calc((100%-6px)/2.5)] snap-start last:snap-end sm:w-auto sm:shrink rounded-[16px] px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-[0_2px_18px_-4px_rgba(74,13,29,0.08)] border flex items-center gap-2 sm:gap-3 animate-pulse min-h-[62px] sm:min-h-[76px]",
                t.card
              )}
            >
              <div className={cn("w-7 h-7 sm:w-10 sm:h-10 rounded-full shrink-0", t.icon)} />
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className={cn("h-3.5 sm:h-5 w-14 sm:w-20 rounded-md", t.bar)} />
                <div className={cn("h-2.5 w-12 sm:w-16 rounded-md", t.sub)} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: "Total Vehicles",
      mobileLabel: "Vehicles",
      value: String(totalCount),
      icon: CarIcon,
      iconBg: "bg-[#FCEEF1] text-[#881337] border border-[#F7E5E9]",
    },
    {
      label: "Expiring / Due",
      mobileLabel: "Expiring",
      value: String(attentionCount),
      icon: ClockCircleIcon,
      iconBg: "bg-amber-50 text-amber-600 border border-amber-200/80",
    },
    {
      label: "Commercial / Taxi",
      mobileLabel: "Commercial",
      value: String(commercialCount),
      icon: DeliveryIcon,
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
              className="animate-emi-stat-in shrink-0 w-[calc((100%-6px)/2.5)] snap-start last:snap-end sm:w-auto sm:shrink bg-white/95 backdrop-blur-xs rounded-[14px] sm:rounded-[18px] px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-[0_2px_18px_-4px_rgba(74,13,29,0.07)] border border-[#F7E5E9] hover:border-[#ECCBD4] hover:shadow-md transition-all duration-200 flex items-center gap-2 sm:gap-3 min-w-0 min-h-[62px] sm:min-h-[76px] select-none"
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
                <span className="text-[13px] sm:text-lg xl:text-xl font-black text-[#4A0D1D] tracking-tight block truncate leading-tight tabular-nums">
                  {c.value}
                </span>
                <span className="text-[10.5px] sm:text-xs font-semibold text-slate-400 block truncate mt-0.5">
                  <span className="sm:hidden">{c.mobileLabel}</span>
                  <span className="hidden sm:inline">{c.label}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
