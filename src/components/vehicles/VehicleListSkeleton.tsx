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
              <div className="w-7 h-7 rounded-full bg-white/80" />
            </div>
            <div className="h-18 sm:h-24 w-full rounded-xl bg-white/55" />
          </div>

          {/* Title + RC ring */}
          <div className="p-2.5 sm:p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="h-3.5 w-3/4 rounded bg-[#F7E5E9]" />
                <div className="h-2.5 w-1/2 rounded bg-[#FCEEF1]" />
              </div>
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FCEEF1] shrink-0" />
            </div>

            {/* Mobile: 3 stacked compact rows (1:1 match with VehicleCard) */}
            <div className="flex flex-col gap-1.5 sm:hidden pt-0.5">
              <div className="h-6 rounded-lg bg-[#FDF6F7] border border-[#F7E5E9]" />
              <div className="h-6 rounded-lg bg-[#FDF6F7] border border-[#F7E5E9]" />
              <div className="h-6 rounded-lg bg-[#FDF6F7] border border-[#F7E5E9]" />
            </div>

            {/* Desktop / Tablet: 3-column validity pills */}
            <div className="hidden sm:grid sm:grid-cols-3 gap-1.5 pt-1.5 border-t border-[#FCEEF1]">
              <div className="h-10 rounded-[10px] bg-[#FDF6F7] border border-[#F7E5E9]" />
              <div className="h-10 rounded-[10px] bg-[#FDF6F7] border border-[#F7E5E9]" />
              <div className="h-10 rounded-[10px] bg-[#FDF6F7] border border-[#F7E5E9]" />
            </div>

            {/* Footer Quick Actions (Download, Share, MVD — matches VehicleCard) */}
            <div className="flex items-center sm:justify-end gap-1.5">
              <div className="w-9 h-9 sm:w-7.5 sm:h-7.5 rounded-full bg-[#FCEEF1] shrink-0" />
              <div className="w-9 h-9 sm:w-7.5 sm:h-7.5 rounded-full bg-[#FCEEF1] shrink-0" />
              <div className="flex-1 sm:flex-none h-9 sm:w-7.5 sm:h-7.5 rounded-full bg-[#881337]/20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
