"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { TopRightFlowingWaves, BottomLeftFlowingWaves } from "@/components/layout/AppWaveBackground";
import { DashboardHeroCarousel3D } from "@/components/dashboard/DashboardHeroCarousel3D";
import { DashboardStatRow } from "@/components/dashboard/DashboardStatRow";
import { UnifiedDashboardCalendar } from "@/components/dashboard/UnifiedDashboardCalendar";
import {
  GarageSwipeSection,
  EmiSwipeSection,
  SubscriptionSwipeSection,
  DocumentsSwipeSection,
} from "@/components/dashboard/DashboardSwipeSections";
import { GROUP_FEATURE_ORDER } from "@/lib/groupFeatures";

const noop = () => {};

/**
 * Standard Myvello Dashboard loading skeleton matching the exact
 * finalized mobile & desktop layouts 1:1.
 * Note: Smart Discoveries orb/button is intentionally omitted here —
 * it appears ONLY when real pending discoveries > 0.
 */
export function DashboardSkeletonView() {
  return (
    <DashboardLayout hideMobileHeader>
      <div className="relative flex flex-col select-none">
        {/* Mobile Fixed Top Bar Placeholders (Circular Gold-Ringed Avatar + Workspace Pill) */}
        <div className="lg:hidden fixed top-0 left-0 right-0 z-40 min-h-18 pt-[max(env(safe-area-inset-top,0px),0.625rem)] pb-1.5 px-3.5 sm:px-6 flex items-center justify-between pointer-events-none">
          <div className="w-9.5 h-9.5 rounded-full bg-[#141210] border-2 border-[#FCD34D]/60 shadow-[0_4px_14px_-4px_rgba(10,9,8,0.45)] animate-pulse" />
          <div className="h-9.5 w-36 rounded-full bg-white/90 border border-white/80 shadow-[0_6px_18px_-4px_rgba(0,0,0,0.22)] animate-pulse" />
        </div>

        {/* Mobile Sticky Obsidian Hero Banner Skeleton (Real Component) */}
        <div className="lg:hidden sticky top-0 z-10 shrink-0">
          <DashboardHeroCarousel3D variant="mobile-hero" items={[]} isLoading />
        </div>

        {/* Main Sheet below Hero Banner */}
        <div className="relative z-20 lg:z-auto flex-1 flex flex-col">
          {/* Mobile Floating Calendar Orb Placeholder (NO Smart Discoveries placeholder — hidden when 0) */}
          <div className="lg:hidden absolute -top-[22px] right-4 z-30 pointer-events-none">
            <div className="w-11 h-11 rounded-full bg-[#1C1917] border border-amber-300/35 shadow-lg animate-pulse" />
          </div>

          <div className="relative flex-1 bg-[#FDFBF7] lg:bg-transparent shadow-[0_-10px_28px_-10px_rgba(10,9,8,0.32)] lg:shadow-none pt-[28px] lg:pt-6 -mb-[calc(5.5rem+env(safe-area-inset-bottom))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:mb-0 lg:pb-0 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip">
            <TopRightFlowingWaves
              theme="obsidian"
              gradientPrefix="dashboard-loading"
              className="lg:hidden top-0 right-0 z-0"
            />

            <div className="relative z-10 max-w-[1360px] mx-auto">
              <div className="flex flex-col lg:flex-row items-start gap-6">
                {/* Main Column */}
                <div className="flex-1 min-w-0 w-full space-y-7 sm:space-y-8">
                  {/* Desktop Greeting Header Bar Skeleton */}
                  <div className="hidden lg:flex flex-col gap-2 !mb-5 animate-pulse">
                    <div className="h-8 w-72 rounded-xl bg-[#EAE2D2]" />
                    <div className="h-3.5 w-64 rounded-lg bg-[#F1E9D9]" />
                  </div>

                  {/* Desktop-Only KPI Swiper Skeleton (Matches live DashboardStatRow 1:1) */}
                  <div className="hidden lg:block !mt-0 !mb-7">
                    <DashboardStatRow
                      stats={{
                        monthlyOutflow: 0,
                        dueIn30Days: 0,
                        overdueCount: 0,
                        totalActiveItems: 0,
                      }}
                      currency="INR"
                      isLoading
                      activeEmisCount={1}
                      activeSubsCount={1}
                    />
                  </div>

                  {/* Mobile-Only 4-Icon Quick Launcher Skeleton */}
                  <div className="grid lg:hidden grid-cols-4 gap-2 sm:gap-4 pt-4 pb-0 !mb-0 sm:pt-2 sm:pb-0 sm:!mb-0 animate-pulse">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="flex flex-col items-center gap-2.5">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#EFE6D4]" />
                        <div className="space-y-1 flex flex-col items-center">
                          <div className="h-2.5 w-11 rounded bg-[#E7DAC2]" />
                          <div className="h-2.5 w-14 rounded bg-[#EFE6D4]" />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Mobile Symmetrical Top Hairline Divider */}
                  <div className="lg:hidden !mt-[30px] !mb-0 pb-[22px] border-t border-[#ECE2CB]/75" />

                  {/* Swipe Section Skeletons (Real Components) */}
                  <GarageSwipeSection
                    vehicles={[]}
                    currency="INR"
                    isLoading
                    onAdd={noop}
                    onViewAll={noop}
                    onInspectVehicle={noop}
                  />

                  <EmiSwipeSection
                    emis={[]}
                    currency="INR"
                    isLoading
                    onAdd={noop}
                    onViewAll={noop}
                    onMarkPaid={noop}
                  />

                  <SubscriptionSwipeSection
                    subscriptions={[]}
                    currency="INR"
                    isLoading
                    onAdd={noop}
                    onViewAll={noop}
                    onRecordPayment={noop}
                  />

                  <DocumentsSwipeSection
                    documents={[]}
                    isLoading
                    onAdd={noop}
                    onViewAll={noop}
                    onQuickView={noop}
                  />

                  {/* Mobile-Only Bottom THIS MONTH Outro Skeleton */}
                  <div className="lg:hidden !mt-[30px] pt-5 pb-2 sm:pt-6 sm:pb-4 border-t border-[#ECE2CB]/75 flex flex-col items-center animate-pulse">
                    <div className="h-2.5 w-20 rounded bg-[#E6DAC2]" />
                    <div className="mt-2 h-7 w-28 rounded-lg bg-[#DDD0B6]" />
                    <div className="mt-2 h-2.5 w-44 rounded bg-[#EDE4D2]" />

                    <div className="mt-4 w-full">
                      <div className="-mx-3.5 sm:mx-0 py-2.5 sm:px-2.5 sm:rounded-[18px] bg-gradient-to-r from-[#F6EFE0]/90 via-[#FAF5E9]/95 to-[#F6EFE0]/90 border-y sm:border border-[#E7DAC0]">
                        <div className="flex gap-2.5 px-3.5 sm:px-0.5 overflow-hidden">
                          {[0, 1, 2].map((i) => (
                            <div
                              key={i}
                              className="min-w-[148px] shrink-0 h-[62px] rounded-[15px] bg-white/80 border border-[#E7D8BA]/70"
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 h-7 w-28 rounded-lg bg-[#EAE0CC]" />
                    <div className="mt-2 h-2.5 w-40 rounded bg-[#EFE6D4]" />
                  </div>
                </div>

                {/* Desktop Right Rail Skeleton (Real Components) */}
                <div className="hidden lg:block w-[375px] shrink-0 space-y-4">
                  <DashboardHeroCarousel3D
                    variant="desktop-widget"
                    items={[]}
                    isLoading
                  />
                  <UnifiedDashboardCalendar
                    items={[]}
                    activeModules={GROUP_FEATURE_ORDER}
                    isLoading
                  />
                </div>
              </div>
            </div>

            <BottomLeftFlowingWaves
              theme="obsidian"
              gradientPrefix="dashboard-loading"
              className="lg:hidden fixed bottom-0 left-0 z-0"
            />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
