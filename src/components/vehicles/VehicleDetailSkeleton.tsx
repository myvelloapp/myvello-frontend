"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

/**
 * 1:1 Warm Maroon shimmer skeleton matching `/vehicles/[id]` across mobile and desktop:
 * Top Bar + Showroom Hero Card + 3 Validity Progress Rings + 3-Tab Card.
 */
export function VehicleDetailSkeleton() {
  return (
    <DashboardLayout hideHeader isPopup>
      {/* Desktop Window-Level Top-Right Close Button Placeholder */}
      <header className="hidden lg:flex w-full sticky top-0 z-30 min-h-20 px-8 items-center justify-end pointer-events-none select-none">
        <div className="w-11 h-11 rounded-[16px] bg-white/85 border border-[#F7E5E9] animate-pulse" />
      </header>

      <div className="relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-10 space-y-3.5 sm:space-y-5 animate-pulse select-none">
        {/* Top Bar Skeleton */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="lg:hidden w-10 h-10 rounded-[14px] bg-[#F7E5E9]/85" />
            <div className="h-6 w-28 sm:w-36 rounded-lg bg-[#F2CBD5]/65" />
            <div className="hidden sm:block h-5 w-16 rounded-full bg-[#FCEEF1]" />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-[14px] bg-[#881337]/25" />
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-[#F7E5E9]" />
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-[#F7E5E9]" />
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-[#F7E5E9]" />
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-[#F7E5E9]" />
          </div>
        </div>

        {/* Showroom Hero Card Skeleton */}
        <div className="bg-white rounded-[24px] border border-[#F7E5E9] overflow-hidden p-0 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-0 sm:gap-5">
          <div className="w-full sm:w-44 h-52 sm:h-28 rounded-none sm:rounded-[20px] bg-gradient-to-b from-[#FDF6F7] to-[#F7DCE2]/75 shrink-0" />
          <div className="px-4 pt-4 pb-4 sm:p-0 flex-1 flex flex-col items-center sm:items-start gap-2.5">
            <div className="h-6 w-44 sm:w-60 rounded-lg bg-[#F7E5E9]" />
            <div className="h-7 w-36 rounded-md bg-[#FCEEF1]" />
            <div className="w-full sm:w-56 pt-2.5 mt-1 border-t border-[#FCEEF1] sm:border-0 sm:pt-0 sm:mt-0 flex items-center justify-center sm:justify-start gap-4">
              <div className="h-3.5 w-14 rounded bg-[#FCEEF1]" />
              <div className="h-3.5 w-12 rounded bg-[#FCEEF1]" />
              <div className="h-3.5 w-12 rounded bg-[#FCEEF1]" />
            </div>
          </div>
        </div>

        {/* 3 Validity Progress Rings Skeleton */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="bg-white rounded-[16px] sm:rounded-[18px] border border-[#F7E5E9] p-3 flex flex-col sm:flex-row items-center gap-2"
            >
              <div className="w-11 h-11 rounded-full bg-[#FCEEF1] shrink-0" />
              <div className="w-full flex flex-col items-center sm:items-start gap-1.5">
                <div className="h-3 w-12 rounded bg-[#F7E5E9]" />
                <div className="h-2.5 w-16 rounded bg-[#FCEEF1]" />
                <div className="h-2 w-10 rounded bg-[#FDF6F7]" />
              </div>
            </div>
          ))}
        </div>

        {/* Unified 3-Tab Vehicle Papers Card Skeleton */}
        <div className="bg-white rounded-[24px] border border-[#F7E5E9] overflow-hidden">
          <div className="px-4 sm:px-6 pt-3.5 pb-3 border-b border-[#FCEEF1] flex items-center gap-2">
            <div className="h-7 w-32 rounded-full bg-[#FCEEF1]" />
            <div className="h-7 w-24 rounded-full bg-[#FDF6F7]" />
            <div className="h-7 w-28 rounded-full bg-[#FDF6F7]" />
          </div>
          <div className="p-3.5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="rounded-[20px] border border-[#F7E5E9] bg-[#FDF6F7]/55 p-3.5 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-11 h-11 rounded-[14px] bg-[#FCEEF1] shrink-0" />
                  <div className="flex-1 space-y-1.5 pt-0.5">
                    <div className="h-3.5 w-36 rounded bg-[#F7E5E9]" />
                    <div className="h-3 w-24 rounded bg-[#FCEEF1]" />
                  </div>
                </div>
                <div className="pt-2.5 border-t border-[#FCEEF1] flex items-center gap-1.5">
                  <div className="h-8.5 flex-1 rounded-full bg-[#FCEEF1]" />
                  <div className="w-8.5 h-8.5 rounded-full bg-[#FDF6F7] border border-[#F7E5E9]" />
                  <div className="w-8.5 h-8.5 rounded-full bg-[#FDF6F7] border border-[#F7E5E9]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
