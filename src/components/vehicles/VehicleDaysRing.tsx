"use client";

import React, { useEffect, useState } from "react";
import type { Vehicle } from "@/types/vehicle";
import { cn } from "@/lib/utils";

interface VehicleDaysRingProps {
  vehicle: Vehicle;
  size?: "sm" | "md" | "lg";
  className?: string;
  targetOverride?: {
    date: string;
    label: string;
    days: number | null;
  };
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
 * Circular nearest-expiry countdown ring matching DocumentDaysRing & SubscriptionDaysRing.
 */
export function VehicleDaysRing({
  vehicle,
  size = "md",
  className,
  targetOverride,
}: VehicleDaysRingProps) {
  const days_until_due = targetOverride ? targetOverride.days : vehicle.lifecycle.days_until_due;
  const target_date_label = targetOverride ? targetOverride.label : vehicle.lifecycle.target_date_label;
  const urgency_status = targetOverride
    ? targetOverride.days === null
      ? "incomplete"
      : targetOverride.days < 0
      ? "expired"
      : targetOverride.days <= 30
      ? "expiring_soon"
      : "valid"
    : vehicle.lifecycle.urgency_status;
  const isExpired = urgency_status === "expired";
  const isExpiringSoon = urgency_status === "expiring_soon";
  const isArchived = urgency_status === "archived";
  const isIncomplete = urgency_status === "incomplete" || days_until_due === null;

  let progress = 0;
  if (isArchived || isIncomplete) {
    progress = 0;
  } else if (isExpired) {
    progress = 1;
  } else {
    progress = Math.max(0.1, Math.min(0.95, 1 - Math.min(days_until_due, 365) / 365));
  }

  const palette =
    isArchived || isIncomplete
      ? { track: "#F1E6E9", stroke: "#B599A1", text: "text-[#8F5A66]", bg: "bg-[#FCEEF1]/60" }
      : isExpired
      ? { track: "#FFE4E6", stroke: "#E11D48", text: "text-rose-700", bg: "bg-rose-50/80" }
      : isExpiringSoon
      ? { track: "#FEF3C7", stroke: "#D97706", text: "text-amber-700", bg: "bg-amber-50/80" }
      : { track: "#D1FAE5", stroke: "#059669", text: "text-emerald-700", bg: "bg-emerald-50/70" };

  const label = isArchived
    ? "—"
    : isIncomplete
    ? "Add"
    : formatCompactDays(days_until_due);

  const title = isIncomplete
    ? "Add Insurance / PUC / RC validity dates"
    : isExpired
    ? `${target_date_label} expired ${Math.abs(days_until_due)} day(s) ago`
    : `${target_date_label} due in ${days_until_due} day(s)`;

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const radius = 14.5;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - (mounted ? progress : 0));

  return (
    <div
      title={title}
      aria-label={title}
      className={cn(
        "relative rounded-full flex items-center justify-center shrink-0 select-none",
        size === "sm"
          ? "w-8 h-8"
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
            ? "text-[8.5px]"
            : size === "lg"
            ? "text-[13px] sm:text-[18px]"
            : "text-[10px]",
          palette.text
        )}
      >
        {label}
      </span>
    </div>
  );
}
