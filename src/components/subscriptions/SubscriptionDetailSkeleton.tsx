"use client";

import React from "react";

/**
 * Standalone shimmer skeleton for `/subscriptions/[id]` and loading boundary.
 * Dependency-free so Next.js streams it immediately with exact layout parity to EmiDetailSkeleton.
 */
export function SubscriptionDetailSkeleton() {
  return (
    <>
      {/* Desktop Top-Right Close Button Skeleton */}
      <div className="hidden lg:flex w-full min-h-20 px-8 items-center justify-end animate-pulse select-none">
        <div className="w-11 h-11 rounded-[16px] bg-white/85 border border-white/60 shadow-xs" />
      </div>

      <div className="relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-8 space-y-3.5 sm:space-y-5 animate-pulse select-none">
        {/* Top Action Bar Skeleton */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-10 h-10 rounded-[14px] bg-white/90 border border-violet-100 shadow-xs shrink-0" />
            <div className="h-5 lg:h-7 w-32 lg:w-44 rounded-md bg-violet-950/12" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block h-10 w-24 rounded-[14px] bg-violet-500/20" />
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-violet-100 shadow-xs" />
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-violet-100 shadow-xs" />
          </div>
        </div>

        {/* MOBILE (< sm): Membership Pass Hero Skeleton */}
        <div className="sm:hidden bg-white rounded-[24px] border border-violet-200/80 shadow-[0_12px_30px_-10px_rgba(46,16,101,0.12)] overflow-hidden">
          <div className="px-4 pt-4 pb-3.5 bg-gradient-to-br from-[#FCFAFF] via-[#F5EFFF] to-[#ECE2FF] space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="w-[54px] h-[54px] rounded-[16px] bg-violet-950/10 shrink-0" />
              <div className="flex-1 min-w-0 space-y-2 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-4 w-32 rounded-md bg-violet-950/15" />
                  <div className="h-5 w-16 rounded-full bg-violet-950/10" />
                </div>
                <div className="h-3 w-40 rounded bg-violet-950/10" />
              </div>
            </div>

            <div className="rounded-[18px] bg-white/95 border border-violet-200/75 p-3.5 space-y-3">
              <div className="flex items-end justify-between gap-2">
                <div className="space-y-1.5">
                  <div className="h-7 w-24 rounded-md bg-violet-950/15" />
                  <div className="h-3 w-32 rounded bg-violet-950/10" />
                </div>
                <div className="space-y-1.5 flex flex-col items-end">
                  <div className="h-5 w-20 rounded-full bg-violet-950/10" />
                  <div className="h-3 w-20 rounded bg-violet-950/12" />
                </div>
              </div>
              <div className="pt-2.5 border-t border-violet-100/80 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="h-2.5 w-28 rounded bg-violet-950/10" />
                  <div className="h-2.5 w-8 rounded bg-violet-950/12" />
                </div>
                <div className="h-1.5 w-full rounded-full bg-violet-100" />
              </div>
            </div>
          </div>
          <div className="px-4 py-3 bg-white border-t border-violet-100/80">
            <div className="h-10 w-full rounded-full bg-violet-500/20" />
          </div>
        </div>

        {/* MOBILE (< sm): 3-Tile Bento Dashboard Skeleton */}
        <div className="sm:hidden grid grid-cols-3 gap-2">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-[18px] border border-violet-200/75 px-2.5 py-3 flex flex-col items-center gap-1.5"
            >
              <div className="w-8 h-8 rounded-full bg-violet-950/10" />
              <div className="h-3.5 w-14 rounded bg-violet-950/15" />
              <div className="h-2.5 w-12 rounded bg-violet-950/10" />
              <div className="h-2 w-10 rounded bg-violet-950/8" />
            </div>
          ))}
        </div>

        {/* DESKTOP (sm+): Hero Overview Card Skeleton */}
        <div className="hidden sm:block bg-white rounded-[22px] border border-violet-100/90 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)] p-5">
          <div className="flex items-center gap-5">
            <div className="relative shrink-0 pb-3">
              <div className="w-[120px] h-[112px] rounded-[16px] bg-violet-950/10" />
              <div className="w-16 h-6 rounded-full bg-violet-950/12 border-2 border-white mx-auto -mt-3 shadow-xs" />
            </div>

            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="h-5 w-4/5 max-w-[260px] rounded-md bg-violet-950/15" />
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-violet-950/12 shrink-0" />
                <div className="h-3 w-36 rounded bg-violet-950/10" />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="h-6 w-32 rounded-full bg-violet-100/75" />
                <div className="h-6 w-24 rounded-full bg-slate-100" />
              </div>
              <div className="space-y-1.5 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-3 w-24 rounded bg-violet-950/10" />
                  <div className="h-3 w-16 rounded bg-violet-950/10" />
                  <div className="h-3 w-8 rounded bg-violet-950/12" />
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100" />
              </div>
            </div>
          </div>
        </div>

        {/* DESKTOP (sm+): 5 KPI Cards Row Skeleton */}
        <div className="hidden sm:flex overflow-x-hidden gap-3 -mx-6 px-6 lg:mx-0 lg:px-0 xl:grid xl:grid-cols-5 xl:gap-3">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="shrink-0 w-auto min-w-[234px] max-w-[300px] xl:min-w-0 xl:max-w-none xl:w-auto xl:shrink bg-white/95 rounded-[16px] px-4 py-3 xl:px-3 shadow-[0_4px_20px_-4px_rgba(46,16,101,0.06)] border border-violet-100/90 flex items-center gap-2.5"
            >
              <div className="w-9 h-9 rounded-full bg-violet-950/10 shrink-0" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="h-3.5 w-20 rounded bg-violet-950/15" />
                <div className="h-2.5 w-24 rounded bg-violet-950/10" />
                <div className="h-2 w-28 rounded bg-violet-950/8" />
              </div>
            </div>
          ))}
        </div>

        {/* Main 3-Tab Card Skeleton */}
        <div className="bg-white rounded-[22px] border border-violet-100/90 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)] overflow-hidden">
          <div className="px-3 sm:px-6 pt-3 sm:pt-3.5 pb-2.5 border-b border-slate-100 flex items-center gap-1.5 overflow-hidden">
            <div className="h-8 w-28 sm:w-40 rounded-full bg-[#EFEAFE] border border-violet-200/70 shrink-0" />
            <div className="h-8 w-24 sm:w-36 rounded-full bg-violet-950/[0.045] shrink-0" />
            <div className="h-8 w-24 sm:w-40 rounded-full bg-violet-950/[0.045] shrink-0" />
          </div>

          <div className="px-4 sm:px-6 pt-3.5 pb-2 flex items-center justify-between gap-2">
            <div className="h-4 w-36 rounded bg-violet-950/15" />
            <div className="h-3 w-24 rounded bg-slate-200/75" />
          </div>

          <div className="divide-y divide-slate-100/80 pb-2">
            <div className="flex items-center gap-2.5 px-4 sm:px-6 pt-2.5 pb-1">
              <div className="h-3 w-8 rounded bg-slate-200/80" />
              <div className="h-px flex-1 bg-slate-100" />
            </div>
            {[0, 1, 2].map((row) => (
              <div key={row} className="px-4 sm:px-6 py-3.5 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-violet-950/10 shrink-0" />
                  <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                    <div className="h-3.5 w-36 sm:w-44 rounded bg-violet-950/15" />
                    <div className="h-3.5 w-14 rounded bg-violet-950/15" />
                  </div>
                </div>
                <div className="pl-10 space-y-1">
                  <div className="h-2.5 w-4/5 rounded bg-slate-200/80" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
