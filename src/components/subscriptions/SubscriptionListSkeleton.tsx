"use client";

import React from "react";

/**
 * Shared responsive skeleton for the Active Subscriptions section.
 * Mirrors the compact 2-row Mobile Subscription Card (with Days Ring & Mark Paid CTA)
 * and Desktop Horizontal Card 1:1 to eliminate layout shift.
 */
export function SubscriptionListSkeleton({ count = 3 }: { count?: number }) {
  const rows = Array.from({ length: count }, (_, idx) => idx);

  return (
    <>
      {/* Mobile Compact 2-Row Card Skeletons (sm:hidden) */}
      <div className="sm:hidden space-y-2.5">
        {rows.map((row) => (
          <div
            key={row}
            className="bg-white rounded-[18px] px-3.5 py-2.5 animate-pulse border border-slate-200/75 shadow-[0_4px_18px_-4px_rgba(46,16,101,0.07)]"
          >
            {/* Row 1: Logo + Name/Status + Category | Days Ring + Menu */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-11 h-11 rounded-[13px] bg-violet-100/75 shrink-0" />
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <div className="h-3.5 bg-slate-200/80 rounded w-24" />
                    <div className="h-[18px] bg-emerald-100/75 rounded-full w-11" />
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded w-20" />
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="w-9 h-9 rounded-full border-2 border-violet-200/70 bg-violet-50/50 shrink-0" />
                <div className="w-7.5 h-7.5 rounded-full bg-slate-100 shrink-0" />
              </div>
            </div>

            {/* Row 2: Price + Due Date (Left) & Mark as Paid CTA (Right) */}
            <div className="mt-2 pt-2 border-t border-slate-100/90 flex items-center justify-between gap-2.5">
              <div className="space-y-1.5">
                <div className="flex items-baseline gap-1">
                  <div className="h-4 bg-slate-200/85 rounded w-14" />
                  <div className="h-2.5 bg-slate-100 rounded w-10" />
                </div>
                <div className="h-2.5 bg-slate-100 rounded w-28" />
              </div>

              <div className="h-8 w-28 rounded-full bg-violet-200/75 shrink-0" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Horizontal Card Skeletons (hidden sm:block) */}
      <div className="hidden sm:block space-y-3">
        {rows.map((row) => (
          <div
            key={row}
            className="bg-white rounded-[18px] px-4 py-3.5 border border-slate-200/75 shadow-[0_4px_18px_-4px_rgba(46,16,101,0.07)] flex items-center gap-4 animate-pulse"
          >
            <div className="w-[84px] h-[64px] rounded-[14px] bg-violet-50/90 shrink-0" />
            <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-6 space-y-1.5">
                <div className="h-4 bg-slate-200/80 rounded w-36" />
                <div className="h-2.5 bg-slate-100 rounded w-28" />
                <div className="h-5 bg-violet-50 rounded-full w-32" />
              </div>
              <div className="lg:col-span-6 flex items-center gap-2">
                <div className="h-3 bg-slate-100 rounded w-28" />
                <div className="h-6.5 w-16 bg-violet-50 rounded-full" />
              </div>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0 pl-2">
              <div className="space-y-1 flex flex-col items-end">
                <div className="h-4 bg-slate-200/80 rounded w-16" />
                <div className="h-2 bg-slate-100 rounded w-12" />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-8 w-26 rounded-full bg-violet-200/75" />
                <div className="w-9 h-9 rounded-full border-2 border-violet-200/70 bg-violet-50/50" />
                <div className="w-8 h-8 rounded-full bg-slate-100" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
