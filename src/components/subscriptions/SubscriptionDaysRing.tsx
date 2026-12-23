"use client";

import React, { useEffect, useState } from "react";
import { computeSubscriptionCycleProgress } from "@/lib/subscriptionBrands";
import { cn } from "@/lib/utils";
import type { BillingCycle, SubscriptionStatus } from "@/types/subscription";

interface SubscriptionDaysRingProps {
  nextPaymentDate?: string | null;
  billingCycle?: BillingCycle | string;
  billingInterval?: number;
  fallbackDays?: number | null;
  status?: SubscriptionStatus | string;
  animated?: boolean;
  className?: string;
}

/**
 * Compact circular progress gauge indicating how many days remain in the active billing cycle.
 */
export function SubscriptionDaysRing({
  nextPaymentDate,
  billingCycle = "monthly",
  billingInterval = 1,
  fallbackDays,
  status = "active",
  animated = true,
  className,
}: SubscriptionDaysRingProps) {
  const isPaused = status === "paused";
  const isInactive = status === "cancelled" || status === "archived";

  const { daysLeft, totalCycleDays, progress } = computeSubscriptionCycleProgress(
    nextPaymentDate,
    billingCycle,
    billingInterval,
    fallbackDays
  );

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const radius = 14.5;
  const circumference = 2 * Math.PI * radius;
  const effectiveProgress = isPaused || isInactive ? 0 : animated && mounted ? progress : 0;
  const strokeDashoffset = circumference * (1 - effectiveProgress);

  const isOverdue = !isPaused && !isInactive && daysLeft !== null && daysLeft < 0;
  const isDueToday = !isPaused && !isInactive && daysLeft === 0;
  const isDueSoon =
    !isPaused && !isInactive && daysLeft !== null && daysLeft > 0 && daysLeft <= 5;

  const palette = isPaused || isInactive
    ? {
        track: "#E2E8F0",
        stroke: "#94A3B8",
        text: "text-slate-400",
        bg: "bg-slate-50/70",
      }
    : isOverdue || isDueToday
    ? {
        track: "#FFE4E6",
        stroke: "#E11D48",
        text: "text-rose-700",
        bg: "bg-rose-50/60",
      }
    : isDueSoon
    ? {
        track: "#FEF3C7",
        stroke: "#D97706",
        text: "text-amber-700",
        bg: "bg-amber-50/60",
      }
    : {
        track: "#EDE9FE",
        stroke: "#7C3AED",
        text: "text-[#1E1042]",
        bg: "bg-violet-50/50",
      };

  let labelText = "—";
  let titleText = "No upcoming due date";

  if (isPaused) {
    labelText = "||";
    titleText = "Subscription paused";
  } else if (isInactive) {
    labelText = "—";
    titleText = `Subscription ${status}`;
  } else if (daysLeft !== null) {
    if (daysLeft < 0) {
      const overdueDays = Math.abs(daysLeft);
      labelText = `-${overdueDays}d`;
      titleText = `${overdueDays} day${overdueDays === 1 ? "" : "s"} overdue`;
    } else if (daysLeft === 0) {
      labelText = "0d";
      titleText = `Due today (${totalCycleDays}d cycle)`;
    } else {
      labelText = `${daysLeft}d`;
      titleText = `${daysLeft} day${daysLeft === 1 ? "" : "s"} remaining (${totalCycleDays}d cycle)`;
    }
  }

  return (
    <div
      title={titleText}
      aria-label={titleText}
      className={cn(
        "relative w-8.5 h-8.5 rounded-full flex items-center justify-center shrink-0 select-none",
        palette.bg,
        className
      )}
    >
      <svg
        viewBox="0 0 36 36"
        className="w-full h-full -rotate-90 pointer-events-none"
        aria-hidden="true"
      >
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke={palette.track}
          strokeWidth="3.2"
        />
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke={palette.stroke}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>

      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center font-black tabular-nums leading-none tracking-tight text-[8px]",
          palette.text
        )}
      >
        {labelText}
      </span>
    </div>
  );
}
