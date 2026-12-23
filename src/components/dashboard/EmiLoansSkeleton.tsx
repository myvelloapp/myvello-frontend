"use client";

import React from "react";

/**
 * Shared responsive skeleton for the Active Loans section.
 * Matches the standalone mobile (sm:hidden) and desktop (hidden sm:block) card geometry 1:1.
 */
export function EmiLoansSkeleton({ count = 3 }: { count?: number }) {
  const rows = Array.from({ length: count }, (_, idx) => idx);

  return (
    <>
      {/* Mobile High-Fidelity Shimmer Card Skeletons (sm:hidden) */}
      <div className="sm:hidden space-y-2.5">
        {rows.map((row) => (
          <div
            key={row}
            className="bg-white rounded-[18px] p-3 flex items-stretch gap-3 animate-pulse border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)]"
          >
            {/* Left Category Tile Skeleton */}
            <div className="w-[96px] shrink-0 rounded-[14px] bg-emerald-50/75 px-2 py-2.5 flex flex-col items-center justify-center gap-2">
              <div className="w-14 h-12 rounded-xl bg-white/85" />
              <div className="space-y-1 w-full flex flex-col items-center">
                <div className="h-3.5 bg-slate-200/80 rounded w-14" />
                <div className="h-2 bg-slate-200/60 rounded w-11" />
              </div>
            </div>

            {/* Right Column Skeleton */}
            <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="h-3.5 bg-slate-200/80 rounded w-32" />
                    <div className="h-2.5 bg-slate-100 rounded w-24" />
                  </div>
                  <div className="w-7.5 h-7.5 rounded-full bg-slate-100 shrink-0" />
                </div>

                <div className="h-4.5 bg-emerald-50/80 rounded-full w-32" />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between gap-1">
                  <div className="h-2 bg-slate-100 rounded w-14" />
                  <div className="h-2 bg-slate-100 rounded w-14" />
                  <div className="h-2 bg-slate-100 rounded w-6" />
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full w-full" />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="h-7 w-16 rounded-full bg-amber-50" />
                <div className="h-8 w-28 rounded-full bg-emerald-200/70" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Standalone Horizontal Card Skeletons (hidden sm:block) */}
      <div className="hidden sm:block space-y-3">
        {rows.map((row) => (
          <div
            key={row}
            className="bg-white rounded-[18px] px-4 py-3.5 border border-slate-200/80 shadow-[0_4px_18px_-4px_rgba(15,23,42,0.06)] flex items-center gap-4 animate-pulse"
          >
            <div className="w-[96px] h-[72px] rounded-[14px] bg-emerald-50/75 shrink-0" />
            <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-6 space-y-2">
                <div className="h-4 bg-slate-200/80 rounded w-44" />
                <div className="h-3 bg-slate-100 rounded w-32" />
                <div className="h-4.5 bg-emerald-50/80 rounded-full w-36" />
              </div>
              <div className="lg:col-span-6 space-y-2">
                <div className="flex justify-between">
                  <div className="h-2.5 bg-slate-100 rounded w-24" />
                  <div className="h-2.5 bg-slate-100 rounded w-8" />
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full w-full" />
                <div className="flex items-center gap-2 pt-0.5">
                  <div className="h-3 bg-slate-100 rounded w-24" />
                  <div className="h-6 w-16 bg-amber-50 rounded-full" />
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0 pl-2">
              <div className="space-y-1 flex flex-col items-end">
                <div className="h-4 bg-slate-200/80 rounded w-16" />
                <div className="h-2 bg-slate-100 rounded w-12" />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-8 w-28 rounded-full bg-emerald-200/70" />
                <div className="h-8 w-8 rounded-full bg-slate-100" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
