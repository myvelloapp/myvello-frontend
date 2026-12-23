"use client";

import React from "react";
import { cn } from "@/lib/utils";

const SCOPE_SKELETON_THEMES = [
  {
    card: "bg-[#F1FBF5] border-[#CBEFE0]",
    art: "bg-emerald-500/15",
    pill: "bg-[#E7F8EE]",
  },
  {
    card: "bg-[#F7F3FF] border-[#E3D7FC]",
    art: "bg-violet-500/15",
    pill: "bg-[#F3EEFF]",
  },
  {
    card: "bg-[#FFFBF0] border-[#FCE8B8]",
    art: "bg-amber-500/15",
    pill: "bg-[#FFF7DF]",
  },
];

/**
 * Shimmer skeleton matching /family/new mobile & desktop geometry with EMI shimmer palette (CLS = 0).
 */
export function NewGroupSkeleton() {
  return (
    <div className="w-full select-none">
      {/* Desktop Window-Level Top-Right Close Button Placeholder */}
      <div className="hidden lg:flex w-full min-h-20 px-8 items-center justify-end animate-pulse">
        <div className="w-11 h-11 rounded-[16px] bg-white/90 border border-white/80 shadow-2xs" />
      </div>

      <div className="relative w-full min-h-dvh lg:min-h-0 px-4 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),1rem)] lg:pt-0 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] max-w-[1240px] mx-auto animate-pulse">
        <div className="max-w-[780px] mx-auto space-y-5">
          {/* Top Bar Placeholder */}
          <div className="flex items-center gap-3 pb-1 lg:pb-0">
            <div className="lg:hidden w-10 h-10 rounded-[14px] bg-white/90 border border-white/80 shadow-2xs shrink-0" />
            <div className="h-5 sm:h-6 lg:h-9 w-36 sm:w-44 lg:w-56 rounded-lg lg:rounded-xl bg-emerald-950/12" />
          </div>

          {/* Use Group For Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 rounded bg-emerald-950/15" />
              <div className="h-3 w-24 rounded bg-emerald-950/10" />
            </div>
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              {SCOPE_SKELETON_THEMES.map((theme, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "rounded-[18px] sm:rounded-[20px] p-2.5 sm:p-4 min-h-[104px] sm:min-h-[126px] border-[1.5px] flex flex-col justify-between",
                    theme.card
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div className={cn("w-11 h-9 sm:w-15 sm:h-13 rounded-xl", theme.art)} />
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

          {/* Group Name White Card Placeholder */}
          <div className="space-y-2">
            <div className="h-4 w-28 rounded bg-emerald-950/15" />
            <div className="bg-white rounded-[20px] border border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)] divide-y divide-slate-100">
              <div className="h-14 px-4 flex items-center gap-3">
                <div className="w-5 h-5 rounded-md bg-emerald-950/10" />
                <div className="h-4 w-44 rounded bg-emerald-950/10" />
              </div>
              <div className="p-4 flex items-center gap-2 flex-wrap">
                {[1, 2, 3, 4].map((pill) => (
                  <div key={pill} className="h-7 w-24 rounded-full bg-[#E7F8EE]" />
                ))}
              </div>
            </div>
          </div>

          {/* Primary Submit CTA */}
          <div className="h-12 sm:h-[52px] w-full rounded-2xl bg-[#0B8F3B]/35" />
        </div>
      </div>
    </div>
  );
}
