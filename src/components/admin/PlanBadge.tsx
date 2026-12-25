"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function normalizePlanId(planId?: string | null): "free" | "pro" | "ultra" {
  const id = (planId || "free").toLowerCase();
  if (id === "ultra" || id === "family") return "ultra";
  if (id === "pro") return "pro";
  return "free";
}

export function getPlanDisplayLabel(planId?: string | null): string {
  const normalized = normalizePlanId(planId);
  if (normalized === "ultra") return "Ultra";
  if (normalized === "pro") return "Pro";
  return "Free";
}

export function PlanBadge({
  planId,
  className,
}: {
  planId?: string | null;
  className?: string;
}) {
  const normalized = normalizePlanId(planId);
  const label = getPlanDisplayLabel(planId);

  const style =
    normalized === "ultra"
      ? {
          pill: "bg-[#141210] text-amber-300 border-[#292524]",
          dot: "bg-amber-400",
        }
      : normalized === "pro"
      ? {
          pill: "bg-amber-50 text-[#92400E] border-amber-200/90",
          dot: "bg-[#B45309]",
        }
      : {
          pill: "bg-[#F3EFE8] text-stone-600 border-[#E7E5E0]",
          dot: "bg-stone-400",
        };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold tracking-normal border whitespace-nowrap",
        style.pill,
        className
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", style.dot)} />
      {label}
    </span>
  );
}
