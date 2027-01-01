"use client";

import React from "react";

const LOAN_CARD_SKELETONS = Array.from({ length: 8 }, (_, idx) => idx);
const PROGRESS_STEP_WIDTHS = ["w-16", "w-14", "w-14", "w-16"];

/**
 * High-fidelity responsive skeleton for Add New EMI (/emis/new).
 * Kept in its own standalone module so loading.tsx streams instantaneously
 * before the interactive wizard bundle parses, matching both mobile and desktop layouts 1:1.
 */
export function NewEmiSkeleton() {
  return (
    <div className="w-full select-none">
      {/* Desktop Window-Level Close Button Placeholder (matches fixed/sticky desktop header) */}
      <div className="hidden lg:flex w-full min-h-20 px-8 items-center justify-end animate-pulse">
        <div className="w-11 h-11 rounded-[16px] bg-white/80 border border-white/60 shadow-2xs" />
      </div>

      <div className="relative w-full min-h-dvh lg:min-h-0 px-4 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),1rem)] lg:pt-0 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] max-w-[1240px] mx-auto animate-pulse">
        {/* Responsive 2-Column Skeleton (Mobile 1-col, Desktop 12-col with Live Preview) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Main Wizard Column */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {/* Single-Row Top Bar: Back + Title + Upload/Scan Quick Actions */}
            <div className="flex items-center justify-between gap-3 pb-1 lg:pb-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="lg:hidden w-10 h-10 rounded-[14px] bg-white/90 border border-white/80 shadow-2xs shrink-0" />
                <div className="h-5 sm:h-6 lg:h-9 w-28 sm:w-36 lg:w-48 rounded-lg lg:rounded-xl bg-emerald-950/12" />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="w-10 h-10 rounded-[14px] lg:w-11 lg:h-11 lg:rounded-2xl bg-[#0B8F3B]/25" />
                <div className="w-10 h-10 rounded-[14px] lg:w-11 lg:h-11 lg:rounded-2xl bg-[#024D27]/25" />
              </div>
            </div>

            {/* Mobile Summary Capsule Skeleton */}
            <div className="lg:hidden bg-white rounded-2xl border border-emerald-100/90 p-3 shadow-[0_2px_14px_-4px_rgba(2,54,27,0.05)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#EDF8F2] border border-emerald-100/90 shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-3 w-20 rounded bg-[#D5EADF]/80" />
                  <div className="h-5 w-16 rounded bg-emerald-950/15" />
                </div>
              </div>
              <div className="h-9 w-24 rounded-xl bg-emerald-50 border border-emerald-200/70 shrink-0" />
            </div>

            {/* 4-Step Continuous Progress Track */}
            <div className="space-y-2 pt-0.5">
              <div className="h-3.5 w-32 rounded bg-[#0E6A39]/25" />
              <div className="w-full h-1.5 bg-[#D5EADF]/80 rounded-full overflow-hidden">
                <div className="h-full w-1/4 bg-[#025E31]/35 rounded-full" />
              </div>
              <div className="grid grid-cols-4 gap-2 pt-0.5">
                {PROGRESS_STEP_WIDTHS.map((w, idx) => (
                  <div
                    key={idx}
                    className={`h-3 ${w} rounded bg-[#D5EADF]/70 ${
                      idx === 1 || idx === 2 ? "mx-auto sm:mx-0" : idx === 3 ? "ml-auto sm:ml-0" : ""
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Step 1 Section 1: Loan Type 4x2 Grid Skeleton */}
            <div className="space-y-2">
              <div className="h-4 w-24 rounded bg-emerald-950/15" />
              <div className="bg-white rounded-[22px] border border-emerald-100/80 p-3 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.05)]">
                <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                  {LOAN_CARD_SKELETONS.map((slot) => (
                    <div
                      key={slot}
                      className="rounded-2xl p-1.5 pt-2 pb-2 bg-emerald-50/45 border border-emerald-200/50 flex flex-col items-center gap-1.5"
                    >
                      <div className="w-full h-11 sm:h-13 rounded-xl bg-white/80" />
                      <div className="h-2.5 w-12 rounded bg-[#D5EADF]/80" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 1 Section 2: Loan Details 3-Row Card Skeleton */}
            <div className="space-y-2">
              <div className="h-4 w-28 rounded bg-emerald-950/15" />
              <div className="bg-white rounded-[20px] border border-emerald-100/80 shadow-[0_4px_20px_-6px_rgba(2,54,27,0.05)] divide-y divide-emerald-100/75">
                <div className="h-13 px-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-md bg-[#E9F5EE]" />
                    <div className="h-3.5 w-40 rounded bg-[#D5EADF]/75" />
                  </div>
                  <div className="w-4 h-4 rounded bg-[#E9F5EE]" />
                </div>
                <div className="h-13 px-4 flex items-center justify-between">
                  <div className="h-3.5 w-24 rounded bg-[#D5EADF]/75" />
                  <div className="w-5 h-5 rounded-full bg-[#E9F5EE]" />
                </div>
                <div className="h-13 px-4 flex items-center">
                  <div className="h-3.5 w-48 rounded bg-[#D5EADF]/70" />
                </div>
              </div>
            </div>

            {/* Bottom Next Step Button Placeholder */}
            <div className="pt-2">
              <div className="w-full h-12 rounded-2xl bg-emerald-600/25" />
            </div>
          </div>

          {/* Right Column (Desktop lg+): Live Preview Sidebar Skeleton */}
          <div className="hidden lg:block lg:col-span-5 xl:col-span-4 space-y-4">
            <div className="bg-white rounded-[22px] border border-emerald-100/90 p-5 shadow-[0_4px_24px_-4px_rgba(2,54,27,0.06)] space-y-5">
              {/* Preview Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#EDF8F2] border border-emerald-100" />
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-24 rounded bg-[#D5EADF]/75" />
                    <div className="h-3.5 w-32 rounded bg-emerald-950/15" />
                  </div>
                </div>
                <div className="h-5 w-24 rounded-full bg-emerald-50 border border-emerald-100" />
              </div>

              {/* Big Monthly Instalment Display */}
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100/80 flex flex-col items-center space-y-2">
                <div className="h-2.5 w-28 rounded bg-emerald-800/20" />
                <div className="h-8 w-20 rounded-lg bg-emerald-950/15" />
                <div className="h-2.5 w-36 rounded bg-[#D5EADF]/70" />
              </div>

              {/* Stacked Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <div className="h-2.5 w-20 rounded bg-emerald-200/70" />
                  <div className="h-2.5 w-20 rounded bg-teal-200/70" />
                </div>
                <div className="w-full h-2 bg-[#E9F5EE] rounded-full" />
              </div>

              {/* Key-Value Breakdown Rows */}
              <div className="divide-y divide-emerald-100/75">
                {[1, 2, 3, 4, 5].map((row) => (
                  <div key={row} className="py-2.5 flex items-center justify-between">
                    <div className="h-3 w-28 rounded bg-[#D5EADF]/70" />
                    <div className="h-3 w-14 rounded bg-[#D5EADF]/90" />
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
