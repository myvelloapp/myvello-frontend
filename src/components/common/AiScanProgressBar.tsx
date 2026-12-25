"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";

export type AiProgressTheme = "maroon" | "orange" | "emerald" | "violet";

const THEME_CLASSES: Record<
  AiProgressTheme,
  {
    container: string;
    text: string;
    accentText: string;
    track: string;
    fill: string;
  }
> = {
  maroon: {
    container: "bg-[#FCEEF1] border-[#F7E5E9]",
    text: "text-[#6B0F2B]",
    accentText: "text-[#881337]",
    track: "bg-[#881337]/15",
    fill: "bg-[#881337]",
  },
  orange: {
    container: "bg-[#FFF6E2] border-[#F6D794]",
    text: "text-[#78350F]",
    accentText: "text-[#C2410C]",
    track: "bg-[#EA580C]/15",
    fill: "bg-[#EA580C]",
  },
  emerald: {
    container: "bg-emerald-50/90 border-emerald-200",
    text: "text-[#02361B]",
    accentText: "text-[#047857]",
    track: "bg-emerald-700/15",
    fill: "bg-emerald-700",
  },
  violet: {
    container: "bg-violet-50 border-violet-200",
    text: "text-[#1E1042]",
    accentText: "text-[#5B21B6]",
    track: "bg-violet-700/15",
    fill: "bg-violet-700",
  },
};

/**
 * Reusable theme-aware progress bar for AI Vision / OCR document scanning across
 * all 4 MyVello modules (Vehicles, Documents, EMIs, Subscriptions).
 *
 * When `percent` is omitted, smoothly advances an asymptotic estimate from 8% → 94%
 * so users always see reassuring real-time progress during AI Vision analysis.
 */
export function AiScanProgressBar({
  label,
  theme,
  percent,
  inline = false,
  className,
}: {
  label: string;
  theme: AiProgressTheme;
  percent?: number | null;
  /** When true, renders only the bar + percent without outer card wrapper. */
  inline?: boolean;
  className?: string;
}) {
  const [autoPct, setAutoPct] = useState(12);
  const isControlled = typeof percent === "number" && Number.isFinite(percent);

  useEffect(() => {
    if (isControlled) return;
    setAutoPct(12);
    const interval = window.setInterval(() => {
      setAutoPct((prev) => {
        if (prev >= 94) return prev;
        const step = prev < 40 ? 9 : prev < 70 ? 5 : prev < 85 ? 2.5 : 1;
        return Math.min(94, Math.round((prev + step) * 10) / 10);
      });
    }, 280);
    return () => window.clearInterval(interval);
  }, [isControlled]);

  const pct = Math.max(4, Math.min(100, Math.round(isControlled ? (percent as number) : autoPct)));
  const t = THEME_CLASSES[theme];

  if (inline) {
    return (
      <div className={cn("h-1.5 w-full rounded-full overflow-hidden", t.track, className)}>
        <div
          className={cn("h-full rounded-full transition-[width] duration-200", t.fill)}
          style={{ width: `${pct}%` }}
        />
      </div>
    );
  }

  return (
    <div className={cn("rounded-2xl border px-3.5 py-2.5 text-xs font-bold space-y-2", t.container, t.text, className)}>
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Loader2 className={cn("w-4 h-4 animate-spin shrink-0", t.accentText)} />
          <span className="truncate">{label}</span>
        </div>
        <span className={cn("text-[11px] font-black tabular-nums shrink-0", t.accentText)}>
          {pct}%
        </span>
      </div>
      <div className={cn("h-1.5 w-full rounded-full overflow-hidden", t.track)}>
        <div
          className={cn("h-full rounded-full transition-[width] duration-200", t.fill)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
