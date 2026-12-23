"use client";

import React from "react";

interface DocumentListSkeletonProps {
  viewMode?: "grid" | "list";
  count?: number;
}

export function DocumentListSkeleton({
  viewMode = "grid",
  count = 6,
}: DocumentListSkeletonProps) {
  if (viewMode === "list") {
    return (
      <div className="space-y-3">
        {Array.from({ length: Math.min(count, 4) }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-[18px] p-3 sm:p-4 border border-amber-100/90 shadow-[0_2px_18px_-4px_rgba(120,53,15,0.07)] flex items-center gap-3.5 animate-pulse"
          >
            <div className="w-20 h-20 sm:w-24 sm:h-20 rounded-[13px] bg-gradient-to-br from-[#FFFBF2] via-[#FFF1D6] to-[#FFE7C2] shrink-0" />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-4 w-16 rounded-full bg-amber-100/80" />
                <div className="h-4 w-20 rounded-full bg-slate-100" />
              </div>
              <div className="h-4 w-44 max-w-full rounded bg-slate-200/75" />
              <div className="h-3 w-28 rounded bg-slate-100" />
            </div>
            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              <div className="w-8 h-8 rounded-full bg-amber-50" />
              <div className="w-8 h-8 rounded-full bg-amber-50" />
              <div className="w-16 h-8 rounded-full bg-amber-100/80" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-[16px] sm:rounded-[20px] border border-amber-100/90 shadow-[0_2px_18px_-4px_rgba(120,53,15,0.07)] overflow-hidden animate-pulse flex flex-col"
        >
          {/* Full-bleed edge-to-edge thumbnail skeleton */}
          <div className="h-24 sm:h-30 w-full bg-gradient-to-br from-[#FFFBF2] via-[#FFF1D6] to-[#FFE7C2] border-b border-amber-100/60" />

          <div className="p-2 sm:p-3 space-y-2">
            {/* Label pill + More dot */}
            <div className="flex items-center justify-between gap-2">
              <div className="h-4.5 w-14 rounded-full bg-amber-100/75" />
              <div className="w-6.5 h-6.5 rounded-full bg-slate-100 shrink-0" />
            </div>

            {/* Title + Date/ID + Days Ring */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="h-3.5 w-4/5 rounded bg-slate-200/80" />
                <div className="h-2.5 w-3/5 rounded bg-slate-100" />
              </div>
              <div className="w-7.5 h-7.5 sm:w-8.5 sm:h-8.5 rounded-full bg-amber-100/60 shrink-0" />
            </div>

            {/* Desktop metadata row */}
            <div className="hidden sm:flex items-center justify-between pt-1.5 border-t border-slate-100">
              <div className="h-2.5 w-20 rounded bg-slate-100" />
              <div className="h-2.5 w-24 rounded bg-slate-100" />
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-center sm:justify-between pt-1.5 border-t border-slate-100 sm:pt-0 sm:border-t-0">
              <div className="hidden sm:block h-6 w-20 rounded-full bg-amber-50" />
              <div className="flex items-center justify-center sm:justify-end gap-2 sm:gap-1.5 w-full sm:w-auto">
                <div className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-full bg-amber-50" />
                <div className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-full bg-amber-50" />
                <div className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-full bg-amber-50" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
