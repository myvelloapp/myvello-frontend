"use client";

import React, { useState } from "react";
import type { VaultDocument } from "@/types/document";
import { cn } from "@/lib/utils";

interface DocumentDaysRingProps {
  doc: VaultDocument;
  size?: "sm" | "md" | "lg";
  className?: string;
}

function formatCompactDays(days: number): string {
  const abs = Math.abs(days);
  const sign = days < 0 ? "-" : "";
  if (abs < 100) return `${sign}${abs}d`;
  if (abs < 365) return `${sign}${Math.round(abs / 30)}m`;
  const years = abs / 365;
  return `${sign}${years >= 2 ? Math.round(years) : years.toFixed(1)}y`;
}

/**
 * Circular validity & alert countdown gauge styled to match SubscriptionDaysRing.
 */
export function DocumentDaysRing({
  doc,
  size = "md",
  className,
}: DocumentDaysRingProps) {
  const { urgency_status, days_until_due, target_date } = doc.lifecycle;
  const [nowMs] = useState(() => Date.now());

  const isLifetime = urgency_status === "lifetime";
  const isArchived = urgency_status === "archived";
  const isExpired = urgency_status === "expired" || (days_until_due !== null && days_until_due < 0);
  const isDueToday = !isLifetime && !isArchived && days_until_due === 0;
  const isExpiringSoon = urgency_status === "expiring_soon";
  const isUpdateDue = urgency_status === "update_due";

  // Compute ring fill ratio (0..1)
  let progress = 0;
  if (isArchived) {
    progress = 0;
  } else if (isLifetime) {
    progress = 1;
  } else if (isExpired || isDueToday) {
    progress = 1;
  } else {
    const issueMs = doc.issue_date ? new Date(doc.issue_date).getTime() : NaN;
    const targetMs = target_date ? new Date(target_date).getTime() : NaN;
    if (Number.isFinite(issueMs) && Number.isFinite(targetMs) && targetMs > issueMs) {
      progress = Math.max(0.08, Math.min(0.96, (nowMs - issueMs) / (targetMs - issueMs)));
    } else if (days_until_due !== null) {
      progress = Math.max(0.1, Math.min(0.95, 1 - Math.min(days_until_due, 365) / 365));
    } else {
      progress = 0.25;
    }
  }

  const palette = isArchived
    ? {
        track: "#E2E8F0",
        stroke: "#94A3B8",
        text: "text-slate-400",
        bg: "bg-slate-50/80",
      }
    : isExpired || isDueToday
    ? {
        track: "#FFE4E6",
        stroke: "#E11D48",
        text: "text-rose-700",
        bg: "bg-rose-50/75",
      }
    : isExpiringSoon
    ? {
        track: "#FFEDD5",
        stroke: "#EA580C",
        text: "text-[#C2410C]",
        bg: "bg-orange-50/75",
      }
    : isUpdateDue
    ? {
        track: "#FEF3C7",
        stroke: "#D97706",
        text: "text-amber-700",
        bg: "bg-amber-50/75",
      }
    : isLifetime
    ? {
        track: "#D1FAE5",
        stroke: "#10B981",
        text: "text-emerald-700",
        bg: "bg-emerald-50/75",
      }
    : {
        track: "#D1FAE5",
        stroke: "#059669",
        text: "text-emerald-700",
        bg: "bg-emerald-50/65",
      };

  let labelText = "—";
  let titleText = "No expiry date";

  if (isArchived) {
    labelText = "—";
    titleText = "Document archived";
  } else if (isLifetime) {
    labelText = "∞";
    titleText = "Lifetime validity — no expiry";
  } else if (days_until_due !== null) {
    labelText = formatCompactDays(days_until_due);
    if (days_until_due < 0) {
      const abs = Math.abs(days_until_due);
      titleText = `Expired ${abs} day${abs === 1 ? "" : "s"} ago`;
    } else if (days_until_due === 0) {
      titleText = "Expires today";
    } else {
      titleText = `${days_until_due} day${days_until_due === 1 ? "" : "s"} remaining`;
    }
  }

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const radius = 14.5;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - (mounted ? progress : 0));

  return (
    <div
      title={titleText}
      aria-label={titleText}
      className={cn(
        "relative rounded-full flex items-center justify-center shrink-0 select-none",
        size === "sm"
          ? "w-8.5 h-8.5"
          : size === "lg"
          ? "w-14 h-14 sm:w-22 sm:h-22"
          : "w-10 h-10",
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
          strokeWidth={size === "lg" ? "2.8" : "3.2"}
        />
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke={palette.stroke}
          strokeWidth={size === "lg" ? "2.8" : "3.2"}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center font-black leading-none tracking-tight tabular-nums",
          size === "sm"
            ? "text-[9px]"
            : size === "lg"
            ? isLifetime
              ? "text-[20px] sm:text-[30px]"
              : "text-[13px] sm:text-[18px]"
            : isLifetime
            ? "text-[14px]"
            : "text-[10px]",
          palette.text
        )}
      >
        {labelText}
      </span>
    </div>
  );
}
