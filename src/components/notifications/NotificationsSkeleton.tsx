"use client";

import React from "react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

interface SkeletonRowSpec {
  thumbBg: string;
  pillBg: string;
  pillWidth: string;
  unread?: boolean;
  hasAction?: boolean;
  titleWidth: string;
  bodyWidth: string;
}

const SKELETON_ROWS: SkeletonRowSpec[] = [
  {
    thumbBg: "bg-[#E2F4FF]/80",
    pillBg: "bg-rose-100/75",
    pillWidth: "w-14",
    unread: true,
    hasAction: true,
    titleWidth: "w-5/6 sm:w-80",
    bodyWidth: "w-full sm:w-[440px]",
  },
  {
    thumbBg: "bg-[#E7F8EE]",
    pillBg: "bg-rose-100/75",
    pillWidth: "w-14",
    unread: true,
    hasAction: true,
    titleWidth: "w-3/4 sm:w-72",
    bodyWidth: "w-11/12 sm:w-[400px]",
  },
  {
    thumbBg: "bg-[#FFF1F2]",
    pillBg: "bg-[#E7F8EE]",
    pillWidth: "w-16",
    unread: true,
    hasAction: true,
    titleWidth: "w-4/5 sm:w-76",
    bodyWidth: "w-full sm:w-[420px]",
  },
  {
    thumbBg: "bg-[#F3EEFF]",
    pillBg: "bg-[#F3EEFF]",
    pillWidth: "w-16",
    unread: false,
    hasAction: false,
    titleWidth: "w-2/3 sm:w-64",
    bodyWidth: "w-5/6 sm:w-[340px]",
  },
  {
    thumbBg: "bg-[#E2F4FF]/80",
    pillBg: "bg-emerald-950/[0.06]",
    pillWidth: "w-14",
    unread: false,
    hasAction: false,
    titleWidth: "w-3/4 sm:w-72",
    bodyWidth: "w-4/5 sm:w-[360px]",
  },
];

/**
 * Shimmer skeleton matching the redesigned /notifications mobile & desktop geometry (CLS = 0).
 */
export function NotificationsSkeleton() {
  const { isDashboardTheme, isSubscriptionTheme, isDocumentTheme, isVehicleTheme } = useWorkspace();
  const pickTheme = <T,>(emi: T, sub: T, doc: T, veh?: T, dash?: T): T =>
    isDashboardTheme && dash !== undefined
      ? dash
      : isVehicleTheme && veh !== undefined
      ? veh
      : isDocumentTheme
      ? doc
      : isSubscriptionTheme
      ? sub
      : emi;

  return (
    <div className="relative pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none min-h-dvh">
      <div className="relative z-10 max-w-[1360px] mx-auto flex flex-col gap-4 sm:gap-5 animate-pulse">
        {/* Mobile Header Skeleton (Single-row parity with Back + Title/Badge + 3 Action Tiles) */}
        <div className="lg:hidden flex items-center justify-between gap-2.5 pb-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 border shadow-2xs shrink-0",
                pickTheme("border-emerald-100/80", "border-violet-100/80", "border-amber-100/80", "border-[#F7E5E9]", "border-[#E7E5E0]")
              )}
            />
            <div
              className={cn(
                "h-5 w-24 rounded-lg shrink-0",
                pickTheme("bg-emerald-950/12", "bg-violet-950/12", "bg-amber-950/12", "bg-[#4A0D1D]/12", "bg-[#141210]/12")
              )}
            />
            <div className="h-5 w-8 rounded-full bg-rose-100/80 shrink-0" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 border shadow-2xs",
                pickTheme("border-emerald-100/80", "border-violet-100/80", "border-amber-100/80", "border-[#F7E5E9]", "border-[#E7E5E0]")
              )}
            />
            <div
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 border shadow-2xs",
                pickTheme("border-emerald-100/80", "border-violet-100/80", "border-amber-100/80", "border-[#F7E5E9]", "border-[#E7E5E0]")
              )}
            />
            <div
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 border shadow-2xs",
                pickTheme("border-emerald-100/80", "border-violet-100/80", "border-amber-100/80", "border-[#F7E5E9]", "border-[#E7E5E0]")
              )}
            />
          </div>
        </div>

        {/* Desktop Header Skeleton */}
        <div className="hidden lg:flex items-center justify-between gap-4 lg:pb-1">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "h-8 w-36 rounded-xl",
                pickTheme("bg-emerald-950/12", "bg-violet-950/12", "bg-amber-950/12", "bg-[#4A0D1D]/12", "bg-[#141210]/12")
              )}
            />
            <div className="h-6 w-20 rounded-full bg-rose-100/80" />
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className={cn(
                "h-10 w-32 rounded-full border",
                pickTheme(
                  "bg-[#E7F8EE] border-emerald-200/70",
                  "bg-[#EFE7FE] border-violet-200/70",
                  "bg-[#FFF3EB] border-orange-200/70",
                  "bg-[#FCEEF1] border-[#F7E5E9]",
                  "bg-[#F4F1EB] border-[#DFD8C8]"
                )
              )}
            />
            <div
              className={cn(
                "h-10 w-28 rounded-full bg-white/95 border",
                pickTheme("border-emerald-100/80", "border-violet-100/80", "border-amber-100/80", "border-[#F7E5E9]", "border-[#E7E5E0]")
              )}
            />
            <div
              className={cn(
                "w-10 h-10 rounded-full bg-white/95 border",
                pickTheme("border-emerald-100/80", "border-violet-100/80", "border-amber-100/80", "border-[#F7E5E9]", "border-[#E7E5E0]")
              )}
            />
          </div>
        </div>

        {/* Main Pure-White Reminders Card Skeleton */}
        <div
          className={cn(
            "bg-white rounded-[22px] border overflow-hidden",
            pickTheme(
              "border-emerald-100/80 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]",
              "border-violet-100/85 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]",
              "border-amber-100/90 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]",
              "border-[#F7E5E9] shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]",
              "border-[#E7E5E0] shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]"
            )
          )}
        >
          {/* Pill Tabs Bar Skeleton */}
          <div className="px-3 sm:px-6 pt-3 sm:pt-3.5 pb-2.5 border-b border-slate-100 flex items-center gap-1.5 overflow-hidden">
            <div
              className={cn(
                "h-8 w-20 rounded-full border shrink-0",
                pickTheme(
                  "bg-[#E7F8EE] border-emerald-200/70",
                  "bg-[#EFE7FE] border-violet-200/70",
                  "bg-[#FFF3EB] border-orange-200/70",
                  "bg-[#FCEEF1] border-[#F7E5E9]",
                  "bg-[#F4F1EB] border-[#DFD8C8]"
                )
              )}
            />
            <div className="h-8 w-24 rounded-full bg-rose-50/80 border border-rose-100/70 shrink-0" />
            <div className="h-8 w-26 rounded-full bg-slate-100/80 shrink-0" />
            <div className="h-8 w-20 rounded-full bg-slate-100/80 shrink-0" />
          </div>

          {/* Notification Rows Skeleton */}
          <div className="divide-y divide-slate-100">
            {SKELETON_ROWS.map((row, idx) => (
              <div
                key={idx}
                className="px-3.5 sm:px-6 py-3.5 sm:py-4 flex items-start gap-3 sm:gap-4"
              >
                {/* Left Thumbnail + Optional Top-Right Unread Dot */}
                <div
                  className={cn(
                    "relative w-[52px] h-[46px] sm:w-[62px] sm:h-[52px] rounded-[14px] shrink-0",
                    row.thumbBg
                  )}
                >
                  {row.unread && (
                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-400/75 ring-2 ring-white" />
                  )}
                </div>

                {/* Right Text + Meta + Rounded-Full Action Pill */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-3 w-24 sm:w-32 rounded bg-slate-200/70" />
                      <div className={cn("h-4 rounded-full shrink-0", row.pillWidth, row.pillBg)} />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="h-3 w-12 rounded bg-slate-200/60" />
                      <div className="w-4 h-4 rounded-full bg-slate-200/50" />
                    </div>
                  </div>

                  <div className={cn("h-4 max-w-full rounded-md bg-slate-200/80", row.titleWidth)} />

                  <div className="space-y-1.5">
                    <div className={cn("h-3 max-w-full rounded bg-slate-200/60", row.bodyWidth)} />
                    {row.hasAction && (
                      <div className="h-3 w-2/3 sm:hidden rounded bg-slate-200/60" />
                    )}
                  </div>

                  {row.hasAction && (
                    <div className="pt-0.5 flex items-center gap-3.5">
                      <div className={cn("h-8 w-32 sm:w-36 rounded-full border", pickTheme("bg-[#E7F8EE] border-emerald-200/70", "bg-[#EFE7FE] border-violet-200/70", "bg-[#FFF3EB] border-orange-200/70", "bg-[#FCEEF1] border-[#F7E5E9]", "bg-[#F4F1EB] border-[#DFD8C8]"))} />
                      <div className="h-3.5 w-14 rounded-md bg-slate-200/70" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
