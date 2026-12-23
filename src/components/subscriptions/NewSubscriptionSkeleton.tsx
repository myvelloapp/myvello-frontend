"use client";

import React from "react";

/**
 * High-fidelity responsive skeleton for Add New Subscription (/subscriptions/new),
 * mirroring NewEmiSkeleton in the cosmic purple-violet theme.
 */
export function NewSubscriptionSkeleton() {
  return (
    <div className="w-full select-none">
      {/* Desktop Window-Level Close Button Placeholder */}
      <div className="hidden lg:flex w-full min-h-20 px-8 items-center justify-end animate-pulse">
        <div className="w-11 h-11 rounded-[16px] bg-white/80 border border-white/60 shadow-2xs" />
      </div>

      <div className="relative w-full min-h-dvh lg:min-h-0 px-4 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),1rem)] lg:pt-0 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] max-w-[1240px] mx-auto animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Main Column */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-1 lg:pb-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="lg:hidden w-10 h-10 rounded-[14px] bg-white/90 border border-white/80 shadow-2xs shrink-0" />
                <div className="h-5 sm:h-6 lg:h-9 w-40 sm:w-48 lg:w-64 rounded-lg lg:rounded-xl bg-violet-950/12" />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="w-10 h-10 rounded-[14px] lg:w-11 lg:h-11 lg:rounded-2xl bg-[#6D28D9]/20" />
                <div className="w-10 h-10 rounded-[14px] lg:w-11 lg:h-11 lg:rounded-2xl bg-[#2E1065]/20" />
              </div>
            </div>

            {/* Mobile Summary Capsule Skeleton */}
            <div className="lg:hidden bg-white rounded-2xl border border-violet-100/90 p-3 shadow-[0_2px_14px_-4px_rgba(46,16,101,0.05)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#F3EFFC] border border-violet-100/90 shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-3 w-20 rounded bg-slate-200/80" />
                  <div className="h-5 w-16 rounded bg-violet-950/15" />
                </div>
              </div>
              <div className="h-9 w-24 rounded-xl bg-violet-50 border border-violet-200/70 shrink-0" />
            </div>

            {/* 2-Step Progress Track */}
            <div className="space-y-1.5 pt-0.5">
              <div className="h-3.5 w-36 rounded bg-[#6D28D9]/25" />
              <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                <div className="h-full w-1/2 bg-[#6D28D9]/35 rounded-full" />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <div className="h-3 w-24 rounded bg-slate-200/70" />
                <div className="h-3 w-24 rounded bg-slate-200/70 ml-auto sm:ml-0" />
              </div>
            </div>

            {/* Step 1 Card 1: Service Details */}
            <div className="space-y-2">
              <div className="h-4 w-28 rounded bg-violet-950/15" />
              <div className="bg-white rounded-[20px] border border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.05)] divide-y divide-slate-100">
                <div className="h-13 px-4 flex items-center justify-between">
                  <div className="h-3.5 w-44 rounded bg-slate-200/75" />
                  <div className="h-4 w-4 rounded bg-slate-200/60" />
                </div>
                <div className="h-13 px-4 flex items-center justify-between">
                  <div className="h-3.5 w-36 rounded bg-slate-200/75" />
                  <div className="h-4 w-4 rounded-full bg-slate-200/60" />
                </div>
                <div className="h-13 px-4 flex items-center justify-between">
                  <div className="h-3.5 w-28 rounded bg-slate-200/65" />
                  <div className="h-4 w-4 rounded bg-slate-200/60" />
                </div>
              </div>
            </div>

            {/* Step 1 Card 2: Plan & Billing */}
            <div className="space-y-2">
              <div className="h-4 w-28 rounded bg-violet-950/15" />
              <div className="bg-white rounded-[20px] border border-violet-100/80 shadow-[0_4px_20px_-6px_rgba(46,16,101,0.05)] divide-y divide-slate-100">
                <div className="h-13 px-4 flex items-center justify-between">
                  <div className="h-3.5 w-32 rounded bg-slate-200/75" />
                  <div className="h-6 w-16 rounded-full bg-violet-50" />
                </div>
                <div className="h-14 px-4 flex items-center gap-2">
                  <div className="h-7 w-16 rounded-full bg-violet-100" />
                  <div className="h-7 w-16 rounded-full bg-slate-100" />
                  <div className="h-7 w-20 rounded-full bg-slate-100" />
                </div>
                <div className="h-13 px-4 flex items-center justify-between">
                  <div className="h-3.5 w-28 rounded bg-slate-200/75" />
                  <div className="h-6 w-11 rounded-full bg-violet-100" />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <div className="h-12 w-full rounded-2xl bg-[#6D28D9]/25" />
            </div>
          </div>

          {/* Right Live Summary Card Skeleton */}
          <div className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-24">
            <div className="bg-white rounded-[22px] border border-violet-100/90 p-5 shadow-[0_4px_24px_-4px_rgba(46,16,101,0.07)] space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-11 h-11 rounded-xl bg-[#F3EFFC] border border-violet-200/70" />
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-16 rounded bg-slate-200/80" />
                    <div className="h-3.5 w-28 rounded bg-violet-950/15" />
                  </div>
                </div>
                <div className="h-5 w-20 rounded-full bg-violet-50" />
              </div>

              <div className="bg-[#F7F4FD] rounded-2xl p-4 flex flex-col items-center gap-2">
                <div className="h-2.5 w-28 rounded bg-slate-200/80" />
                <div className="h-8 w-24 rounded-lg bg-violet-950/15" />
                <div className="h-3 w-36 rounded bg-slate-200/75" />
              </div>

              <div className="space-y-3 pt-1">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="flex items-center justify-between">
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
