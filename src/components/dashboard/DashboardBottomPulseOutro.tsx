"use client";

import React, { useEffect, useRef, useState } from "react";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface DashboardBottomPulseOutroProps {
  monthlyOutflow: number;
  currency: string;
  overdueCount: number;
}

/**
 * Option A — Editorial Typography Poster at the bottom of the Dashboard.
 * Bare warm cream canvas (no boxes, no cards, no logo icon, no shadows).
 * Exact 1:1 Web match to approved Android `DashboardBottomPulseOutro`.
 */
export function DashboardBottomPulseOutro({
  monthlyOutflow,
  currency,
  overdueCount,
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
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const statusText =
    overdueCount > 0
      ? `Combined monthly outflow  •  ${overdueCount} overdue`
      : "Combined monthly outflow  •  All caught up";

  return (
    <div
      ref={ref}
      className={cn(
        "pt-8 pb-6 sm:pt-10 sm:pb-8 px-4 flex flex-col items-center text-center select-none transition-all duration-500 ease-out will-change-transform",
        revealed ? "opacity-100 scale-100 translate-y-0" : "opacity-60 scale-[0.95] translate-y-1.5"
      )}
    >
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

      {/* Hairline-flanked wordmark (NO logo icon, exact casing: MyVello) */}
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
