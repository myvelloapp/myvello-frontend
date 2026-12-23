"use client";

import React from "react";
import { cn } from "@/lib/utils";

const MODULE_SKELETON_THEMES = [
  {
    card: "bg-[#F1FBF5] border-[#CBEFE0]",
    art: "bg-emerald-500/15",
  },
  {
    card: "bg-[#F7F3FF] border-[#E3D7FC]",
    art: "bg-violet-500/15",
  },
  {
    card: "bg-[#FFFBF0] border-[#FCE8B8]",
    art: "bg-amber-500/15",
  },
];

/**
 * Shimmer skeleton matching /family/[id] mobile & desktop popup layout with EMI shimmer palette (CLS = 0).
 */
export function GroupDetailSkeleton() {
  return (
    <div className="w-full select-none">
      {/* Desktop Top-Right Close Button Placeholder (matches /emis/[id] & /family/new) */}
      <div className="hidden lg:flex w-full min-h-20 px-8 items-center justify-end animate-pulse">
        <div className="w-11 h-11 rounded-[16px] bg-white/90 border border-white/80 shadow-2xs" />
      </div>

      <div className="relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-10 space-y-4 sm:space-y-5 animate-pulse">
        {/* Top Bar Placeholder */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-10 h-10 rounded-[14px] bg-white/90 border border-white/80 shadow-2xs shrink-0" />
            <div className="h-5 sm:h-6 lg:h-8 w-36 sm:w-48 rounded-lg lg:rounded-xl bg-emerald-950/12" />
            <div className="hidden sm:block h-5 w-16 rounded-full bg-[#E7F8EE]" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-white/80 shadow-2xs" />
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-white/80 shadow-2xs" />
          </div>
        </div>

        {/* Responsive 12-Col Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            {/* Enabled Modules */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="h-4 w-32 rounded bg-emerald-950/15" />
                <div className="h-3 w-36 rounded bg-emerald-950/10" />
              </div>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                {MODULE_SKELETON_THEMES.map((theme, slot) => (
                  <div
                    key={slot}
                    className={cn(
                      "rounded-[18px] sm:rounded-[20px] p-2.5 sm:p-4 min-h-[104px] sm:min-h-[126px] border-[1.5px] flex flex-col justify-between",
                      theme.card
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div className={cn("w-11 h-9 sm:w-14 sm:h-12 rounded-xl", theme.art)} />
                      <div className="w-5.5 h-5.5 sm:w-6.5 sm:h-6.5 rounded-full bg-white/90 border border-white" />
                    </div>
                    <div className="space-y-1.5 mt-2">
                      <div className="h-3.5 sm:h-4 w-20 rounded bg-emerald-950/15" />
                      <div className="h-2.5 w-14 rounded bg-emerald-950/10" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Invite Code Card */}
            <div className="bg-white rounded-[20px] border border-emerald-100/80 p-4 sm:p-5 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-4 w-32 rounded bg-emerald-950/12" />
                <div className="h-7 w-28 rounded-lg bg-[#E7F8EE]" />
              </div>
              <div className="flex items-center gap-2">
                <div className="h-10.5 flex-1 rounded-xl bg-emerald-950/[0.045]" />
                <div className="h-10.5 w-24 rounded-xl bg-[#25D366]/35" />
              </div>
            </div>

            {/* Scoped Commitment Card (Matches Shared Loans w/ 3D Category Artwork Tiles) */}
            <div className="bg-white rounded-[20px] border border-emerald-100/80 p-4 sm:p-5 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-4 w-32 rounded bg-emerald-950/12" />
                <div className="h-6 w-24 rounded-lg bg-[#E7F8EE]" />
              </div>
              <div className="space-y-2.5">
                {[1, 2].map((row) => (
                  <div
                    key={row}
                    className="p-2.5 sm:p-3 rounded-2xl border border-slate-100 bg-slate-50/55 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-[68px] h-[54px] sm:w-[76px] sm:h-[60px] rounded-[14px] bg-[#E2F4FF]/80 shrink-0" />
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="h-3.5 sm:h-4 w-40 sm:w-48 rounded bg-emerald-950/12" />
                        <div className="h-3 w-32 rounded bg-emerald-950/8" />
                        <div className="h-2.5 w-24 rounded bg-emerald-950/[0.06]" />
                      </div>
                    </div>
                    <div className="space-y-1.5 text-right shrink-0">
                      <div className="h-3.5 sm:h-4 w-18 rounded bg-emerald-950/12 ml-auto" />
                      <div className="h-2.5 w-14 rounded bg-emerald-950/8 ml-auto" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            {/* Members Card */}
            <div className="bg-white rounded-[20px] border border-emerald-100/80 p-4 sm:p-5 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] space-y-3">
              <div className="h-4 w-28 rounded bg-emerald-950/12" />
              {[1, 2].map((row) => (
                <div key={row} className="flex items-center justify-between gap-3 py-1">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-[#E7F8EE]" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-28 rounded bg-emerald-950/12" />
                      <div className="h-2.5 w-36 rounded bg-emerald-950/8" />
                    </div>
                  </div>
                  <div className="h-5 w-14 rounded-full bg-emerald-950/[0.05]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
