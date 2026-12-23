"use client";

import React from "react";

export function VehicleListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-[18px] sm:rounded-[20px] border border-[#F7E5E9] shadow-[0_2px_18px_-4px_rgba(74,13,29,0.06)] overflow-hidden animate-pulse"
        >
          {/* Header plate + image area */}
          <div className="px-2.5 sm:px-3.5 pt-2.5 sm:pt-3 pb-2 bg-[#FCEEF1]/60 border-b border-[#F7E5E9]/70 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="h-6 w-24 sm:w-28 rounded-[7px] bg-white/90" />
              <div className="w-6.5 h-6.5 rounded-full bg-white/80" />
            </div>
            <div className="h-18 sm:h-24 w-full rounded-xl bg-white/50" />
          </div>

          {/* Title + RC ring */}
          <div className="p-2.5 sm:p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="h-3.5 w-3/4 rounded bg-[#F7E5E9]" />
                <div className="h-2.5 w-1/2 rounded bg-slate-100" />
              </div>
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FCEEF1] shrink-0" />
            </div>

            {/* 3 validity progress pills */}
            <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-[#FCEEF1]">
              <div className="h-10 rounded-[10px] bg-slate-50 border border-slate-100" />
              <div className="h-10 rounded-[10px] bg-slate-50 border border-slate-100" />
              <div className="h-10 rounded-[10px] bg-slate-50 border border-slate-100" />
            </div>

            {/* Footer docs pill + quick actions */}
            <div className="pt-1.5 border-t border-[#FCEEF1] flex items-center justify-between gap-2">
              <div className="h-5 w-16 rounded-full bg-[#FCEEF1]/90" />
              <div className="flex items-center gap-1">
                <div className="w-7 h-7 rounded-full bg-[#FCEEF1]/80" />
                <div className="w-7 h-7 rounded-full bg-[#FCEEF1]/80" />
                <div className="w-7 h-7 rounded-full bg-[#FCEEF1]/80" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
