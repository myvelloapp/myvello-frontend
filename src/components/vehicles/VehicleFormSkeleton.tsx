"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

/**
 * High-fidelity 1:1 maroon shimmer skeleton matching VehicleFormWizard
 * across both mobile (<lg single column) and desktop (lg 2-column preview + wizard).
 */
export function VehicleFormSkeleton() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      {/* Desktop top-right close button placeholder */}
      <header className="hidden lg:flex w-full sticky top-0 z-30 min-h-20 px-8 items-center justify-end pointer-events-none select-none">
        <div className="w-11 h-11 rounded-[16px] bg-white/85 border border-[#F7E5E9] animate-pulse" />
      </header>

      <div className="relative w-full min-h-dvh lg:min-h-0 px-4 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),1rem)] lg:pt-0 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] max-w-[1240px] mx-auto select-none">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Wizard Steps */}
          <div className="lg:col-span-7 space-y-4">
            {/* Header Bar (Mobile Back Button + Title) */}
            <div className="flex items-center gap-3">
              <div className="lg:hidden w-9 h-9 rounded-[11px] bg-white/90 border border-[#F7E5E9] animate-pulse shrink-0" />
              <div className="h-6 w-52 rounded-lg bg-[#F3DFE4]/90 animate-pulse" />
            </div>

            {/* Mobile Live Summary Capsule */}
            <div className="lg:hidden rounded-[22px] bg-white/90 border border-[#F7E5E9] p-3.5 shadow-[0_4px_20px_-8px_rgba(74,13,29,0.08)] flex items-center gap-3">
              <div className="w-[74px] h-[56px] rounded-[14px] bg-[#FCEEF1] animate-pulse shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="h-4 w-36 rounded-md bg-[#F3DFE4] animate-pulse" />
                <div className="h-3 w-24 rounded-md bg-[#F7E5E9] animate-pulse" />
              </div>
              <div className="h-6 w-14 rounded-full bg-[#FCEEF1] animate-pulse shrink-0" />
            </div>

            {/* 3-Step Progress Track */}
            <div className="space-y-2 pt-0.5">
              <div className="grid grid-cols-3 gap-2">
                <div className="h-1.5 rounded-full bg-[#881337]/25 animate-pulse" />
                <div className="h-1.5 rounded-full bg-[#F3DFE4] animate-pulse" />
                <div className="h-1.5 rounded-full bg-[#F3DFE4] animate-pulse" />
              </div>
              <div className="flex items-center justify-between">
                <div className="h-3 w-28 rounded bg-[#F3DFE4] animate-pulse" />
                <div className="h-3 w-14 rounded bg-[#F7E5E9] animate-pulse" />
              </div>
            </div>

            {/* 3 Action Tiles: Camera | Images/PDF | Add from a link */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-[20px] bg-white/90 border border-[#F7E5E9] py-5 px-3 flex flex-col items-center gap-2.5 shadow-[0_4px_18px_-8px_rgba(74,13,29,0.06)]"
                >
                  <div className="w-10 h-10 rounded-2xl bg-[#FCEEF1] animate-pulse" />
                  <div className="h-3 w-16 rounded bg-[#F3DFE4] animate-pulse" />
                </div>
              ))}
            </div>

            {/* IND Number Plate Card */}
            <div className="rounded-[22px] bg-white/90 border border-[#F7E5E9] p-4 sm:p-5 space-y-3 shadow-[0_4px_20px_-8px_rgba(74,13,29,0.07)]">
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-32 rounded bg-[#F3DFE4] animate-pulse" />
                <div className="h-3 w-20 rounded bg-[#F7E5E9] animate-pulse" />
              </div>
              <div className="h-14 w-full rounded-[16px] bg-[#FDF6F7] border border-[#F5D5DC] flex items-center px-3 gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#E2E8F0] animate-pulse shrink-0" />
                <div className="h-5 w-44 rounded bg-[#F3DFE4] animate-pulse" />
              </div>
              <div className="h-3 w-3/4 rounded bg-[#F7E5E9] animate-pulse" />
            </div>

            {/* Bottom CTA Button */}
            <div className="pt-1">
              <div className="h-12 w-full rounded-2xl bg-[#881337]/20 animate-pulse" />
            </div>
          </div>

          {/* Right Column: Desktop Live Preview Card */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="rounded-[28px] bg-white/90 border border-[#F7E5E9] p-6 space-y-5 shadow-[0_12px_36px_-12px_rgba(74,13,29,0.1)]">
              <div className="flex items-center justify-between">
                <div className="h-4 w-28 rounded bg-[#F3DFE4] animate-pulse" />
                <div className="h-6 w-20 rounded-full bg-[#FCEEF1] animate-pulse" />
              </div>
              <div className="h-44 w-full rounded-[22px] bg-[#FCEEF1]/70 animate-pulse" />
              <div className="space-y-2.5">
                <div className="h-5 w-48 rounded bg-[#F3DFE4] animate-pulse" />
                <div className="h-3.5 w-32 rounded bg-[#F7E5E9] animate-pulse" />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="h-16 rounded-2xl bg-[#FDF6F7] border border-[#F7E5E9] animate-pulse" />
                <div className="h-16 rounded-2xl bg-[#FDF6F7] border border-[#F7E5E9] animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
