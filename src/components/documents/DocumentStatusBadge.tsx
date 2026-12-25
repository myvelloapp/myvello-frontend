"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Clock, RefreshCw, ShieldCheck, Archive } from "@/components/icons/SolarIcons";
import type { DocumentLifecycleState } from "@/types/document";
import { cn } from "@/lib/utils";

export function DocumentStatusBadge({
  lifecycle,
  compact = false,
}: {
  lifecycle: DocumentLifecycleState;
  compact?: boolean;
}) {
  const sizeClass = compact
    ? "h-[19px] px-2 text-[9.5px] leading-none gap-1"
    : "h-6 px-2.5 text-[10.5px] gap-1";
  const iconClass = compact ? "w-2.5 h-2.5 shrink-0" : "w-3 h-3 shrink-0";

  const { urgency_status: urgency, days_until_due: days } = lifecycle;

  if (urgency === "archived") {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full font-bold bg-slate-100 text-slate-600 border border-slate-200 shrink-0",
          sizeClass
        )}
      >
        <Archive className={iconClass} />
        Archived
      </span>
    );
  }

  if (urgency === "expired" && days !== null) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full font-bold bg-rose-100 text-rose-800 border border-rose-200 shrink-0",
          sizeClass
        )}
      >
        <AlertCircle className={iconClass} />
        Expired {Math.abs(days)}d ago
      </span>
    );
  }

  if (urgency === "expiring_soon" && days !== null) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full font-bold bg-orange-100 text-[#9A3412] border border-orange-300/80 shrink-0",
          sizeClass
        )}
      >
        <Clock className={iconClass} />
        {days === 0 ? "Expires today" : `Expires in ${days}d`}
      </span>
    );
  }

  if (urgency === "update_due") {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full font-bold bg-amber-100 text-amber-900 border border-amber-300/80 shrink-0",
          sizeClass
        )}
      >
        <RefreshCw className={iconClass} />
        {days === null
          ? "Update due"
          : days < 0
          ? `Update overdue ${Math.abs(days)}d`
          : days === 0
          ? "Update today"
          : `Update in ${days}d`}
      </span>
    );
  }

  if (urgency === "lifetime") {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full font-bold bg-[#FFF6E2] text-[#946010] border border-[#F8DFAC] shrink-0",
          sizeClass
        )}
      >
        <ShieldCheck className={iconClass} />
        Lifetime
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0",
        sizeClass
      )}
    >
      <CheckCircle2 className={iconClass} />
      {days !== null ? `Valid · ${days}d left` : "Valid"}
    </span>
  );
}
