"use client";

import React from "react";

export function NewDocumentSkeleton() {
  return (
    <div className="w-full select-none">
      {/* Desktop Top-Right Close Button Placeholder */}
      <div className="hidden lg:flex w-full min-h-20 px-8 items-center justify-end animate-pulse">
        <div className="w-11 h-11 rounded-[16px] bg-white/80 border border-white/60 shadow-2xs" />
      </div>

      <div className="relative w-full min-h-dvh lg:min-h-0 px-4 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),1rem)] lg:pt-0 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] max-w-[1240px] mx-auto animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Main Wizard Column */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div className="flex items-center gap-3">
              <div className="lg:hidden w-10 h-10 rounded-[14px] bg-white/90 border border-white/80 shadow-2xs shrink-0" />
              <div className="h-6 lg:h-8 w-44 sm:w-56 rounded-xl bg-amber-950/12" />
            </div>

            {/* Top Preview Summary Capsule Skeleton */}
            <div className="bg-white rounded-[20px] border border-[#FCE8B8] p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-[#FFF6E2] border border-[#FCE8B8] shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-28 rounded bg-amber-950/15" />
                  <div className="h-3 w-20 rounded bg-slate-200/80" />
                </div>
              </div>
              <div className="h-9 w-20 rounded-xl bg-amber-50 border border-amber-200/70 shrink-0" />
            </div>

            {/* 3-Step Continuous Progress Track */}
            <div className="space-y-1.5 pt-0.5">
              <div className="h-3.5 w-44 rounded bg-[#C2410C]/25" />
              <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-[#9A3412]/35 rounded-full" />
              </div>
              <div className="grid grid-cols-3 gap-2 pt-0.5">
                <div className="h-3 w-24 rounded bg-slate-200/70" />
                <div className="h-3 w-24 rounded bg-slate-200/70 mx-auto" />
                <div className="h-3 w-24 rounded bg-slate-200/70 ml-auto" />
              </div>
            </div>

            {/* 3 Upload Tiles Skeleton */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 pt-1">
              {[0, 1, 2].map((slot) => (
                <div
                  key={slot}
                  className="h-28 rounded-2xl border border-[#F8DFAC] bg-[#FFF8E8] flex flex-col items-center justify-center gap-2"
                >
                  <div className="w-8 h-8 rounded-xl bg-amber-200/60" />
                  <div className="h-3 w-16 rounded bg-amber-950/12" />
                </div>
              ))}
            </div>
          </div>

          {/* Right Column (Desktop lg+): Live Preview Skeleton */}
          <div className="hidden lg:block lg:col-span-5 xl:col-span-4 space-y-4">
            <div className="bg-white rounded-[22px] border border-[#FCE8B8] p-5 shadow-[0_4px_24px_-4px_rgba(120,53,15,0.06)] space-y-4">
              <div className="h-44 rounded-2xl bg-[#FFF8E8] border border-amber-100" />
              <div className="space-y-2.5">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="flex items-center justify-between py-1">
                    <div className="h-3 w-24 rounded bg-slate-200/75" />
                    <div className="h-3.5 w-20 rounded bg-slate-200/90" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
