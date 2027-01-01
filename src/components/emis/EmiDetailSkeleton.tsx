"use client";

import React from "react";

/**
 * High-fidelity standalone shimmer skeleton for `/emis/[id]` (and `/emis/[id]/loading.tsx`).
 * Kept dependency-free (zero API/chart/modal imports) so Next.js streams it immediately
 * before the page JS bundle finishes hydrating, with exact mobile & desktop layout parity (CLS = 0).
 */
export function EmiDetailSkeleton() {
  return (
    <>
      {/* Desktop Window-Level Top-Right Close Skeleton */}
      <div className="hidden lg:flex w-full min-h-20 px-8 items-center justify-end animate-pulse select-none">
        <div className="w-11 h-11 rounded-[16px] bg-white/85 border border-white/60 shadow-xs" />
      </div>

      <div className="relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-8 space-y-3.5 sm:space-y-5 animate-pulse select-none">
        {/* Top Action Bar Skeleton */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="lg:hidden w-10 h-10 rounded-[14px] bg-white/90 border border-emerald-200/75 shadow-xs shrink-0" />
            <div className="h-5 lg:h-7 w-16 sm:w-32 lg:w-44 rounded-md bg-emerald-950/12" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block h-10 w-32 rounded-[14px] bg-emerald-500/20" />
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-emerald-200/75 shadow-xs" />
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-emerald-200/75 shadow-xs" />
          </div>
        </div>

        {/* MOBILE (< sm): Loan Payoff Cockpit Skeleton */}
        <div className="sm:hidden pt-1 space-y-3">
          <div className="bg-white/95 rounded-[24px] border border-emerald-200/80 p-4 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-[68px] h-[68px] rounded-full bg-emerald-950/10 shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="h-4 w-4/5 rounded-md bg-emerald-950/15" />
                <div className="h-3 w-3/5 rounded bg-emerald-950/10" />
                <div className="flex items-center gap-1.5">
                  <div className="h-5 w-14 rounded-full bg-emerald-100/70" />
                  <div className="h-5 w-20 rounded-full bg-emerald-950/8" />
                </div>
              </div>
            </div>
            <div className="pt-3 border-t border-emerald-100/90 space-y-2">
              <div className="flex items-end justify-between">
                <div className="space-y-1.5">
                  <div className="h-2.5 w-24 rounded bg-emerald-950/10" />
                  <div className="h-7 w-36 rounded-md bg-emerald-950/15" />
                </div>
                <div className="space-y-1">
                  <div className="h-3 w-10 rounded bg-emerald-950/12 ml-auto" />
                  <div className="h-2.5 w-14 rounded bg-emerald-950/8 ml-auto" />
                </div>
              </div>
              <div className="h-2.5 w-full rounded-full bg-emerald-100/70" />
              <div className="flex items-center justify-between">
                <div className="h-2.5 w-20 rounded bg-emerald-950/10" />
                <div className="h-2.5 w-18 rounded bg-emerald-950/10" />
              </div>
            </div>
          </div>

          <div className="bg-white/95 rounded-[20px] border border-emerald-200/80 px-4 py-3 flex items-center justify-between gap-3">
            <div className="space-y-1.5 flex-1">
              <div className="h-2.5 w-24 rounded bg-emerald-950/12" />
              <div className="h-4 w-32 rounded bg-emerald-950/15" />
            </div>
            <div className="h-10 w-28 rounded-full bg-emerald-500/20 shrink-0" />
          </div>
        </div>

        {/* MOBILE (< sm): 3 Smart Insight Tiles Skeleton */}
        <div className="sm:hidden grid grid-cols-3 gap-2">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white/95 rounded-[18px] border border-emerald-200/75 px-2 py-2.5 flex flex-col items-center gap-1.5"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-950/10" />
              <div className="h-3 w-14 rounded bg-emerald-950/15" />
              <div className="h-2.5 w-12 rounded bg-emerald-950/10" />
              <div className="h-2 w-10 rounded bg-emerald-950/8" />
            </div>
          ))}
        </div>

        {/* DESKTOP (sm+): Hero Overview Card Skeleton */}
        <div className="hidden sm:block bg-white rounded-[22px] border border-emerald-200/70 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)] p-5">
          <div className="flex items-center gap-5">
            {/* Left Category Artwork Tile + Docked Status Pill */}
            <div className="relative shrink-0 pb-3">
              <div className="w-[120px] h-[112px] rounded-[16px] bg-emerald-950/10" />
              <div className="w-16 h-6 rounded-full bg-emerald-950/12 border-2 border-white mx-auto -mt-3 shadow-xs" />
            </div>

            {/* Right Loan Meta & Progress Track */}
            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="h-5 w-4/5 max-w-[280px] rounded-md bg-emerald-950/15" />
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-emerald-950/12 shrink-0" />
                <div className="h-3 w-36 rounded bg-emerald-950/10" />
              </div>
              <div className="h-6 w-48 max-w-full rounded-full bg-emerald-100/70" />
              <div className="space-y-1.5 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-3 w-24 rounded bg-emerald-950/10" />
                  <div className="h-3 w-16 rounded bg-emerald-950/10" />
                  <div className="h-3 w-8 rounded bg-emerald-950/12" />
                </div>
                <div className="h-2 w-full rounded-full bg-[#E9F5EE]" />
              </div>
            </div>
          </div>
        </div>

        {/* DESKTOP (sm+): KPI Strip Skeleton (5 Cards) */}
        <div className="hidden sm:flex overflow-x-hidden gap-3 -mx-6 px-6 lg:mx-0 lg:px-0 xl:grid xl:grid-cols-5 xl:gap-3">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="shrink-0 w-auto min-w-[218px] sm:min-w-[234px] max-w-[300px] xl:min-w-0 xl:max-w-none xl:w-auto xl:shrink bg-white/95 rounded-[16px] px-3.5 py-2.5 sm:px-4 sm:py-3 xl:px-3 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] border border-emerald-100/90 flex items-center gap-2.5"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-emerald-950/10 shrink-0" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="h-3.5 w-20 rounded bg-emerald-950/15" />
                <div className="h-2.5 w-24 rounded bg-emerald-950/10" />
                <div className="h-2 w-28 rounded bg-emerald-950/8" />
              </div>
            </div>
          ))}
        </div>

        {/* Main Pill Tabs & Year-Grouped Schedule Card Skeleton */}
        <div className="bg-white rounded-[22px] border border-emerald-200/70 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)] overflow-hidden">
          <div className="px-3 sm:px-6 pt-3 sm:pt-3.5 pb-2.5 border-b border-emerald-100/80 flex items-center gap-1.5 overflow-hidden">
            <div className="h-8 w-26 sm:w-40 rounded-full bg-[#E7F8EE] border border-emerald-200/70 shrink-0" />
            <div className="h-8 w-24 sm:w-36 rounded-full bg-emerald-950/[0.045] shrink-0" />
            <div className="h-8 w-20 sm:w-36 rounded-full bg-emerald-950/[0.045] shrink-0" />
          </div>

          {/* Subheader Row */}
          <div className="px-4 sm:px-6 pt-3.5 pb-2 flex items-center justify-between gap-2">
            <div className="h-4 w-28 rounded bg-emerald-950/15" />
            <div className="flex items-center gap-2">
              <div className="h-3 w-32 rounded bg-emerald-950/10 hidden sm:block" />
              <div className="w-8 h-8 rounded-full bg-[#E9F5EE]" />
            </div>
          </div>

          {/* Year Divider + Instalment Rows */}
          <div className="divide-y divide-emerald-100/75 pb-2">
            <div className="px-4 sm:px-6 py-2 bg-[#F4FBF7]/80">
              <div className="h-3 w-10 rounded bg-[#D5EADF]/80" />
            </div>
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="px-4 sm:px-6 py-3.5 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-emerald-950/10 shrink-0" />
                  <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                    <div className="h-3.5 w-36 sm:w-44 rounded bg-emerald-950/15" />
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="h-5 w-14 rounded-full bg-emerald-950/10" />
                      <div className="h-3.5 w-14 rounded bg-emerald-950/15" />
                    </div>
                  </div>
                </div>
                <div className="pl-10 space-y-1">
                  <div className="h-2.5 w-4/5 rounded bg-[#D5EADF]/80" />
                  <div className="h-2.5 w-2/5 sm:hidden rounded bg-[#D5EADF]/60" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
