"use client";

import React from "react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

function useThemeSkeleton() {
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const pick = <T,>(emi: T, sub: T, doc: T, veh: T, obs: T): T =>
    isDashboardTheme
      ? obs
      : isVehicleTheme
      ? veh
      : isDocumentTheme
      ? doc
      : isSubscriptionTheme
      ? sub
      : emi;

  return {
    cardShadow: pick(
      "shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)] border-emerald-100/90",
      "shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)] border-violet-100/90",
      "shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)] border-amber-100/90",
      "shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)] border-[#F7E5E9]",
      "shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)] border-[#E7E5E0]"
    ),
    blockStrong: pick(
      "bg-emerald-950/12",
      "bg-violet-950/12",
      "bg-amber-950/12",
      "bg-[#4A0D1D]/12",
      "bg-stone-900/12"
    ),
    blockSoft: pick(
      "bg-emerald-950/[0.06]",
      "bg-violet-950/[0.06]",
      "bg-amber-950/[0.06]",
      "bg-[#4A0D1D]/[0.06]",
      "bg-stone-900/[0.06]"
    ),
    tintSurface: pick(
      "bg-[#E9F9EF]/70 border-[#CBEFE0]",
      "bg-[#EFE7FE]/70 border-[#DDD6FE]",
      "bg-[#FFF3EB]/70 border-[#FED7AA]",
      "bg-[#FCEEF1]/70 border-[#F7E5E9]",
      "bg-[#FAF8F4] border-[#E7E5E0]"
    ),
    activePill: pick(
      "bg-[#E9F9EF] border-[#9ADBB8]",
      "bg-[#EFE7FE] border-[#DBC9FA]",
      "bg-[#FFF3EB] border-orange-200/90",
      "bg-[#FCEEF1] border-[#ECCBD4]",
      "bg-[#F4F1EB] border-[#D8D1C4]"
    ),
    avatarRing: pick(
      "bg-[#E7F8EE] ring-emerald-500/15",
      "bg-[#EFE7FE] ring-violet-500/15",
      "bg-[#FFF3EB] ring-orange-500/15",
      "bg-[#FCEEF1] ring-[#881337]/15",
      "bg-[#F4F1EB] ring-stone-500/15"
    ),
    iconBtnBorder: pick(
      "border-emerald-100/80",
      "border-violet-100/80",
      "border-amber-100/80",
      "border-[#F7E5E9]",
      "border-[#E7E5E0]"
    ),
  };
}

/**
 * Theme-aware inline skeleton rendered inside the Account white card while billing data loads.
 */
export function BillingBodySkeleton() {
  const t = useThemeSkeleton();

  return (
    <div className="space-y-6 select-none">
      {/* Top 2-Column Executive Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Current Plan Card Skeleton */}
        <div className={cn("lg:col-span-5 rounded-2xl border p-5 flex flex-col justify-between gap-6", t.tintSurface)}>
          <div className="flex items-start gap-3.5">
            <div className={cn("w-11 h-11 rounded-2xl shrink-0", t.blockStrong)} />
            <div className="space-y-2 flex-1 min-w-0">
              <div className={cn("h-2.5 w-20 rounded", t.blockSoft)} />
              <div className="flex items-center gap-2">
                <div className={cn("h-5 w-32 rounded-md", t.blockStrong)} />
                <div className={cn("h-5 w-14 rounded-full", t.blockSoft)} />
              </div>
              <div className={cn("h-3 w-48 max-w-full rounded", t.blockSoft)} />
            </div>
          </div>
          <div className="pt-3 border-t border-black/5 flex items-center justify-between gap-2">
            <div className={cn("h-6 w-28 rounded-full", t.blockSoft)} />
            <div className={cn("h-4 w-24 rounded", t.blockSoft)} />
          </div>
        </div>

        {/* Live Usage 3x2 Grid Skeleton */}
        <div className={cn("lg:col-span-7 rounded-2xl border p-4 sm:p-5 space-y-3", t.tintSurface)}>
          <div className="flex items-center justify-between">
            <div className={cn("h-3 w-40 rounded", t.blockStrong)} />
            <div className={cn("h-3 w-16 rounded", t.blockSoft)} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="rounded-xl bg-white border border-slate-100 p-3 space-y-2">
                <div className={cn("h-2.5 w-20 rounded", t.blockSoft)} />
                <div className={cn("h-4 w-16 rounded", t.blockStrong)} />
                <div className={cn("h-1.5 w-full rounded-full", t.blockSoft)} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Plans Header + Toggle Skeleton */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className={cn("h-5 w-44 rounded-lg", t.blockStrong)} />
            <div className={cn("h-3 w-72 max-w-full rounded", t.blockSoft)} />
          </div>
          <div className={cn("h-9 w-40 rounded-xl border", t.tintSurface)} />
        </div>

        {/* 3 Plan Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/75 bg-white overflow-hidden"
            >
              <div className={cn("p-5 border-b border-slate-100 space-y-3", i === 3 ? "bg-[#141210]/90" : t.tintSurface)}>
                <div className="flex items-center justify-between gap-2">
                  <div className={cn("h-4 w-28 rounded", i === 3 ? "bg-white/20" : t.blockStrong)} />
                  <div className={cn("h-5 w-14 rounded-full", i === 3 ? "bg-white/15" : t.blockSoft)} />
                </div>
                <div className={cn("h-3 w-full rounded", i === 3 ? "bg-white/10" : t.blockSoft)} />
                <div className={cn("h-8 w-24 rounded-lg mt-2", i === 3 ? "bg-white/20" : t.blockStrong)} />
              </div>
              <div className="p-5 space-y-3">
                <div className={cn("h-10 w-full rounded-xl", t.blockStrong)} />
                {[1, 2, 3, 4, 5].map((row) => (
                  <div key={row} className="flex items-center gap-2">
                    <div className={cn("w-3.5 h-3.5 rounded-full shrink-0", t.blockSoft)} />
                    <div className={cn("h-3 rounded flex-1", t.blockSoft)} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Payment History Table Skeleton */}
      <div className="rounded-2xl border border-slate-200/75 bg-white overflow-hidden">
        <div className={cn("px-5 py-3.5 border-b border-slate-100 flex items-center justify-between", t.tintSurface)}>
          <div className={cn("h-3.5 w-44 rounded", t.blockStrong)} />
          <div className={cn("h-3 w-20 rounded", t.blockSoft)} />
        </div>
        <div className="p-4 space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className={cn("h-11 rounded-xl", t.blockSoft)} />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Full-page route transition skeleton for /account/billing (mirrors AccountSkeleton 1:1, CLS = 0).
 */
export function BillingPageSkeleton() {
  const t = useThemeSkeleton();

  return (
    <div className="relative pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none min-h-dvh">
      <div className="relative z-10 max-w-[1360px] mx-auto space-y-3.5 sm:space-y-4">
        {/* Mobile Header Skeleton */}
        <div className="lg:hidden flex items-center justify-between gap-2.5 pb-0.5">
          <div className="flex items-center gap-2.5">
            <div className={cn("w-10 h-10 rounded-[14px] bg-white/95 border shadow-2xs", t.iconBtnBorder)} />
            <div className={cn("h-5 w-20 rounded-lg", t.blockStrong)} />
          </div>
          <div className={cn("w-10 h-10 rounded-[14px] bg-white/95 border shadow-2xs", t.iconBtnBorder)} />
        </div>

        {/* Desktop Heading Skeleton */}
        <div className={cn("hidden lg:block h-8 w-32 rounded-xl", t.blockStrong)} />

        {/* Profile Hero Card Skeleton */}
        <div className={cn("bg-white rounded-[22px] border p-4 sm:p-5", t.cardShadow)}>
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className={cn("w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full ring-2 shrink-0", t.avatarRing)} />
            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <div className={cn("h-5 w-28 rounded-md", t.blockStrong)} />
                <div className={cn("h-5 w-24 rounded-full border", t.activePill)} />
              </div>
              <div className={cn("h-3.5 w-44 max-w-full rounded", t.blockSoft)} />
              <div className={cn("h-3 w-32 rounded", t.blockSoft)} />
            </div>
          </div>
        </div>

        {/* Unified White Tabbed Card Skeleton */}
        <div className={cn("bg-white rounded-[22px] border overflow-hidden", t.cardShadow)}>
          <div className="px-4 sm:px-6 pt-3 sm:pt-3.5 pb-2.5 border-b border-slate-100 flex items-center gap-1.5">
            <div className={cn("h-8 w-20 rounded-full", t.blockSoft)} />
            <div className={cn("h-8 w-32 rounded-full", t.blockSoft)} />
            <div className={cn("h-8 w-28 rounded-full border", t.activePill)} />
          </div>
          <div className="p-4 sm:p-6">
            <BillingBodySkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}
