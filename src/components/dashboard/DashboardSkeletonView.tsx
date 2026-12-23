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
 * mobile & desktop layout 1:1 (following emis/loading.tsx pattern).
 */
export function DashboardSkeletonView() {
  return (
    <DashboardLayout hideMobileHeader>
      <div className="relative flex flex-col select-none">
        {/* Mobile Fixed Top Bar Placeholders (Menu Orb + Workspace Pill) */}
        <div className="lg:hidden fixed top-0 left-0 right-0 z-40 min-h-18 pt-[max(env(safe-area-inset-top,0px),0.625rem)] pb-1.5 px-3.5 sm:px-6 flex items-center justify-between pointer-events-none">
          <div className="w-11 h-11 rounded-[15px] bg-white/90 border border-white/80 shadow-[0_4px_18px_-4px_rgba(10,9,8,0.28)] animate-pulse" />
          <div className="h-11 w-36 rounded-[15px] bg-white/90 border border-white/80 shadow-[0_6px_18px_-4px_rgba(0,0,0,0.22)] animate-pulse" />
        </div>

        {/* Mobile Sticky Obsidian Hero Banner Skeleton (Real Component) */}
        <div className="lg:hidden sticky top-0 z-10 shrink-0">
          <DashboardHeroCarousel3D variant="mobile-hero" items={[]} isLoading />
        </div>

        {/* Main Sheet below Hero Banner */}
        <div className="relative z-20 lg:z-auto flex-1 flex flex-col">
          {/* Mobile Floating Calendar Orb Placeholder */}
          <div className="lg:hidden absolute -top-6 right-4 z-30 pointer-events-none">
            <div className="w-12 h-12 rounded-full bg-[#1C1917] border border-amber-300/35 shadow-lg animate-pulse" />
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
                  {/* Desktop Greeting Header Bar Skeleton (Aligned level with right-rail banner) */}
                  <div className="hidden lg:flex flex-col gap-2 !mb-5 animate-pulse">
                    <div className="h-8 w-72 rounded-xl bg-stone-200/90" />
                    <div className="h-3.5 w-64 rounded-lg bg-stone-200/70" />
                  </div>

                  {/* Mobile-Only 4-Icon Quick Launcher Skeleton */}
                  <div className="grid lg:hidden grid-cols-4 gap-2 sm:gap-4 pt-4 pb-1 !mb-[17px] sm:pt-2 sm:pb-1 sm:!mb-[21px] animate-pulse">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="flex flex-col items-center gap-2.5">
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-stone-200/75" />
                        <div className="space-y-1 flex flex-col items-center">
                          <div className="h-2.5 w-11 rounded bg-stone-200" />
                          <div className="h-2.5 w-14 rounded bg-stone-200/75" />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Summary Stat Row Skeleton (Real Component) */}
                  <div className="!mt-0 !mb-7 sm:!mt-1 sm:!mb-8 -mx-3.5 px-3.5 py-2.5 sm:mx-0 sm:px-3 sm:rounded-[16px] bg-gradient-to-r from-[#F6EFE0]/85 via-[#FAF5E9]/90 to-[#F6EFE0]/85 border-y sm:border border-[#ECE2CB]/85 lg:bg-none lg:bg-transparent lg:border-0 lg:p-0 lg:rounded-none">
                    <DashboardStatRow
                      stats={{
                        monthlyOutflow: 0,
                        dueIn30Days: 0,
                        overdueCount: 0,
                        totalActiveItems: 0,
                      }}
                      currency="INR"
                      isLoading
                    />
                  </div>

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
