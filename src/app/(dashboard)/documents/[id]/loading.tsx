import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

export default function DocumentDetailLoading() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      {/* Desktop Top-Right Close Button placeholder */}
      <div className="hidden lg:flex w-full min-h-20 px-8 items-center justify-end">
        <div className="w-11 h-11 rounded-[16px] bg-white/80 border border-amber-100 animate-pulse" />
      </div>

      <div className="w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 lg:pt-0 pb-8 space-y-3.5 sm:space-y-5 animate-pulse">
        {/* Top Bar Skeleton */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="lg:hidden w-10 h-10 rounded-[14px] bg-white border border-amber-100/90" />
            <div className="h-6 sm:h-7 w-40 rounded-lg bg-amber-100/75" />
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden sm:block w-10 h-10 rounded-[14px] bg-white border border-amber-100/90" />
            <div className="hidden sm:block w-10 h-10 rounded-[14px] bg-white border border-amber-100/90" />
            <div className="w-10 h-10 rounded-[14px] bg-white border border-amber-100/90" />
            <div className="w-10 h-10 rounded-[14px] bg-white border border-amber-100/90" />
            <div className="w-10 h-10 rounded-[14px] bg-white border border-amber-100/90" />
          </div>
        </div>

        {/* Hero Card Skeleton */}
        <div className="bg-white rounded-[22px] border border-amber-100/90 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)] p-3.5 sm:p-5 flex items-center gap-3.5 sm:gap-5">
          <div className="w-[88px] h-[88px] sm:w-[116px] sm:h-[110px] rounded-[16px] bg-gradient-to-br from-[#FFFBF2] via-[#FFF1D6] to-[#FFE7C2] shrink-0" />
          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="h-5 w-48 max-w-full rounded bg-slate-200/80" />
            <div className="h-3.5 w-36 max-w-full rounded bg-slate-100" />
            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="h-6 w-24 rounded-full bg-amber-50" />
              <div className="h-6 w-28 rounded-full bg-slate-100" />
              <div className="h-6 w-24 rounded-full bg-slate-100" />
            </div>
          </div>
          <div className="hidden sm:block w-22 h-22 rounded-full bg-amber-100/60 shrink-0 mr-1 lg:mr-3" />
        </div>

        {/* 4 KPI Cards Row Skeleton */}
        <div className="flex overflow-x-hidden gap-2.5 xl:grid xl:grid-cols-4 xl:gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="shrink-0 min-w-[218px] sm:min-w-[234px] xl:min-w-0 bg-white rounded-[16px] px-3.5 py-2.5 sm:px-4 sm:py-3 xl:px-3 border border-amber-100/90 shadow-[0_2px_18px_-4px_rgba(120,53,15,0.07)] flex items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-full bg-amber-100/70 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-20 rounded bg-slate-200/80" />
                <div className="h-2.5 w-16 rounded bg-slate-100" />
                <div className="h-2.5 w-24 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>

        {/* 3-Tab Card Skeleton */}
        <div className="w-full bg-white rounded-[22px] border border-amber-100/90 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)] overflow-hidden">
          <div className="px-4 sm:px-6 pt-3.5 pb-3 border-b border-slate-100 flex items-center gap-2">
            <div className="h-8 w-28 rounded-full bg-amber-100/70" />
            <div className="h-8 w-24 rounded-full bg-slate-100" />
            <div className="h-8 w-24 rounded-full bg-slate-100" />
          </div>
          <div className="p-4 sm:p-6">
            <div className="h-[340px] sm:h-[420px] w-full rounded-[18px] bg-gradient-to-br from-[#FFFBF2] via-[#FFF4DF] to-[#FFEBD0]/60" />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
