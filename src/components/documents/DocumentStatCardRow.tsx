"use client";

import React, { useRef, useState, useEffect } from "react";
import {
  DocumentTextIcon,
  ClockCircleIcon,
} from "@solar-icons/react/linear";
import { ShieldCheck as ShieldCheckDuotone } from "@/components/icons/SolarIcons";
import type { DocumentVaultStats } from "@/types/document";
import { cn } from "@/lib/utils";

function useCountUpOnMount(target: number, enabled: boolean, duration = 600): number {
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

export function DocumentStatCardRow({
  stats,
  isLoading,
  mobileBleedClassName = "-mx-3.5 px-3.5 scroll-px-3.5",
}: {
  stats?: DocumentVaultStats | null;
  isLoading?: boolean;
  mobileBleedClassName?: string;
}) {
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
  const lifetimeCount = useCountUpOnMount(stats?.lifetime_count ?? 0, hasData, 640);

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
              card: "bg-gradient-to-r from-[#FFF3EB]/90 via-[#FFFFFF] to-[#FFFFFF] border-orange-200/80",
              icon: "bg-orange-200/70",
              bar: "bg-orange-300/65",
              sub: "bg-orange-100/90",
            },
            {
              card: "bg-gradient-to-r from-[#FEF0CF]/85 via-[#FFFFFF] to-[#FFFFFF] border-amber-200/80",
              icon: "bg-amber-200/75",
              bar: "bg-amber-400/45",
              sub: "bg-amber-100/90",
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
                "shrink-0 w-[calc((100%-6px)/2.5)] snap-start last:snap-end sm:w-auto sm:shrink rounded-[16px] px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-[0_2px_18px_-4px_rgba(120,53,15,0.08)] border flex items-center gap-2 sm:gap-3 animate-pulse min-h-[62px] sm:min-h-[76px]",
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
      label: "Stored Docs",
      value: totalCount,
      icon: DocumentTextIcon,
      iconBg: "bg-orange-50 text-[#EA580C] border border-orange-200/80",
    },
    {
      label: "Expiring / Due",
      value: attentionCount,
      icon: ClockCircleIcon,
      iconBg: "bg-rose-50 text-rose-500 border border-rose-100",
    },
    {
      label: "Lifetime Safe",
      value: lifetimeCount,
      icon: ShieldCheckDuotone,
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
              className="animate-emi-stat-in shrink-0 w-[calc((100%-6px)/2.5)] snap-start last:snap-end sm:w-auto sm:shrink bg-white/95 backdrop-blur-xs rounded-[14px] sm:rounded-[18px] px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-[0_2px_18px_-4px_rgba(120,53,15,0.07)] border border-amber-100/90 transition-all duration-200 hover:shadow-md hover:border-orange-200/90 flex items-center gap-2 sm:gap-3 min-w-0 min-h-[62px] sm:min-h-[76px] select-none"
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
                  className="text-[13px] sm:text-lg xl:text-xl font-black text-[#451A03] tracking-tight block truncate leading-tight"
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
