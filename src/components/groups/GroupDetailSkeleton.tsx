"use client";

import React from "react";

/**
 * Shimmer skeleton matching redesigned /family/[id] Dashboard Obsidian & Gold layout (CLS = 0).
 */
export function GroupDetailSkeleton() {
  return (
    <div className="w-full select-none">
      {/* Desktop Top-Right Close Button Placeholder */}
      <div className="hidden lg:flex w-full min-h-20 px-8 items-center justify-end animate-pulse">
        <div className="w-11 h-11 rounded-[16px] bg-white/95 border border-[#EAE3D7]/60 shadow-2xs" />
      </div>

      <div className="relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-10 space-y-4 sm:space-y-5 animate-pulse">
        {/* Top Bar Placeholder */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 border border-white/80 shadow-2xs shrink-0" />
            <div className="h-5 sm:h-6 lg:h-8 w-36 sm:w-48 rounded-lg lg:rounded-xl bg-[#E7E0D5]" />
            <div className="hidden sm:block h-5 w-16 rounded-full bg-[#F4F1EB]" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-10 h-10 rounded-[14px] bg-white/95 border border-white/80 shadow-2xs" />
            <div className="w-10 h-10 rounded-[14px] bg-white/95 border border-white/80 shadow-2xs" />
          </div>
        </div>

        {/* Hero Summary + Integrated Invite Strip Skeleton */}
        <div className="bg-white rounded-[24px] border border-[#EAE3D7]/60 shadow-[0_6px_24px_-10px_rgba(20,18,16,0.06)] overflow-hidden">
          <div className="p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-[16px] bg-[#F4F1EB] shrink-0" />
                <div className="space-y-2">
                  <div className="h-4 w-24 rounded-full bg-[#EFE9DF]" />
                  <div className="flex gap-1.5">
                    <div className="h-4 w-12 rounded-full bg-[#E9F9EF]" />
                    <div className="h-4 w-14 rounded-full bg-[#F3EEFE]" />
                  </div>
                </div>
              </div>
              <div className="h-9 w-20 sm:w-28 rounded-xl bg-[#F4F1EB]" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="px-3 py-2.5 rounded-[16px] bg-[#FAF8F4]/90 border border-[#EAE3D7]/55 space-y-1.5"
                >
                  <div className="h-2.5 w-12 rounded bg-[#E7E0D5]" />
                  <div className="h-4 w-14 rounded bg-[#DDD4C6]" />
                </div>
              ))}
            </div>
          </div>

          <div className="px-4 sm:px-5 py-3 bg-[#FAF8F4]/85 border-t border-[#EFE9DF] flex items-center gap-2">
            <div className="h-[46px] flex-1 rounded-xl bg-white border border-[#EAE3D7]/65" />
            <div className="h-[46px] w-24 rounded-xl bg-[#25D366]/35" />
          </div>
        </div>

        {/* Two-Column Content Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Left Column: Unified Shared Commitments Card */}
          <div className="lg:col-span-7 bg-white rounded-[24px] border border-[#EAE3D7]/60 overflow-hidden shadow-[0_6px_24px_-10px_rgba(20,18,16,0.06)]">
            <div className="px-4 sm:px-5 pt-3 pb-2.5 border-b border-[#EFE9DF] flex gap-1.5">
              <div className="h-7 w-14 rounded-full bg-[#F4F1EB]" />
              <div className="h-7 w-16 rounded-full bg-[#F5F1EB]" />
              <div className="h-7 w-16 rounded-full bg-[#F5F1EB]" />
            </div>
            <div className="p-3 sm:p-4 bg-[#FAF8F4]/80 space-y-3">
              {[0, 1].map((card) => (
                <div
                  key={card}
                  className="bg-white rounded-[18px] border border-[#EAE3D7]/60 p-3.5 sm:p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-[9px] bg-[#F4F1EB]" />
                      <div className="h-3.5 w-32 rounded bg-[#E7E0D5]" />
                    </div>
                    <div className="h-6 w-20 rounded-lg bg-[#F4F1EB]" />
                  </div>
                  <div className="p-2.5 rounded-[14px] bg-[#FAF8F4]/70 border border-[#EAE3D7]/55 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-[11px] bg-[#EFE9DF]" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-28 rounded bg-[#E7E0D5]" />
                        <div className="h-2.5 w-36 rounded bg-[#EFE9DF]" />
                      </div>
                    </div>
                    <div className="space-y-1.5 text-right">
                      <div className="h-3.5 w-14 rounded bg-[#E7E0D5] ml-auto" />
                      <div className="h-2.5 w-16 rounded bg-[#EFE9DF] ml-auto" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Members + Modules + Privacy */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            <div className="bg-white rounded-[24px] border border-[#EAE3D7]/60 overflow-hidden shadow-[0_6px_24px_-10px_rgba(20,18,16,0.06)]">
              <div className="px-4 sm:px-5 py-3.5 border-b border-[#EFE9DF]">
                <div className="h-3.5 w-24 rounded bg-[#E7E0D5]" />
              </div>
              <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#E7E0D5]" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-32 rounded bg-[#E7E0D5]" />
                    <div className="h-2.5 w-40 rounded bg-[#EFE9DF]" />
                  </div>
                </div>
                <div className="h-5 w-14 rounded-full bg-[#F4F1EB]" />
              </div>
            </div>

            <div className="bg-white rounded-[24px] border border-[#EAE3D7]/60 px-4 sm:px-5 py-4">
              <div className="h-3.5 w-32 rounded bg-[#E7E0D5]" />
              <div className="h-2.5 w-44 rounded bg-[#EFE9DF] mt-2" />
            </div>

            <div className="bg-white rounded-[20px] border border-[#EAE3D7]/60 px-4 py-3.5 flex items-center justify-between">
              <div className="h-3 w-36 rounded bg-[#EFE9DF]" />
              <div className="h-6 w-24 rounded-xl bg-rose-50" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
