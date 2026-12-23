import React from "react";
import { SubscriptionStatCardRow } from "@/components/subscriptions/SubscriptionStatCardRow";
import { SubscriptionHeroCarousel3D } from "@/components/subscriptions/SubscriptionHeroCarousel3D";
import { SubscriptionListSkeleton } from "@/components/subscriptions/SubscriptionListSkeleton";
import { MiniSubscriptionCalendarSkeleton } from "@/components/subscriptions/MiniSubscriptionCalendar";
import { TopRightFlowingWaves, BottomLeftFlowingWaves } from "@/components/layout/AppWaveBackground";

export default function SubscriptionsLoading() {
  return (
    <div className="relative flex flex-col">
      {/* Mobile-First Sticky Hero Skeleton */}
      <div className="lg:hidden sticky top-0 z-10 shrink-0">
        <SubscriptionHeroCarousel3D variant="mobile-hero" isLoading />
      </div>

      {/* Subscriptions Management Sheet Skeleton */}
      <div className="relative z-20 lg:z-auto flex-1 flex flex-col">
        {/* Overlapping Action Orb Placeholders: Calendar (Left) | Discoveries & + Add (Right) */}
        <div className="lg:hidden absolute -top-7 left-0 right-0 z-30 px-4 flex items-center justify-between gap-2.5 pointer-events-none">
          <div className="w-11 h-11 rounded-full bg-indigo-800/85 border border-white/30 shadow-md animate-pulse" />
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-full bg-sky-700/85 border border-white/30 shadow-md animate-pulse" />
            <div className="w-14 h-14 rounded-full bg-violet-700/90 border border-white/35 shadow-lg animate-pulse" />
          </div>
        </div>

        <div className="relative flex-1 bg-[#F3EFFC] lg:bg-transparent shadow-[0_-10px_28px_-10px_rgba(46,16,101,0.22)] lg:shadow-none pt-[32px] lg:pt-6 -mb-[calc(5.5rem+env(safe-area-inset-bottom))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:mb-0 lg:pb-0 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none">
          <TopRightFlowingWaves
            theme="violet"
            gradientPrefix="sub-mobile-loading"
            className="lg:hidden top-0 right-0 z-0"
          />

          <div className="relative z-10 max-w-[1360px] mx-auto">
            <div className="flex flex-col lg:flex-row items-start gap-5 lg:gap-6">
              {/* Left Column */}
              <div className="flex-1 min-w-0 space-y-3 sm:space-y-4 w-full">
                <div className="flex items-center gap-2.5 min-h-[32px] animate-pulse">
                  <div className="h-7 sm:h-8 w-56 rounded-lg bg-slate-200/80" />
                  <div className="hidden sm:block h-7 w-36 rounded-full bg-white/80 border border-violet-200/60" />
                </div>

                <SubscriptionStatCardRow isLoading />

                <div className="pt-1 space-y-3">
                  <div className="flex items-center justify-between gap-2 animate-pulse">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-40 rounded-lg bg-slate-200/80" />
                      <div className="h-5 w-8 rounded-full bg-violet-100" />
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <div className="hidden sm:block w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                      <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                      <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                      <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80" />
                      <div className="hidden sm:block h-9 w-36 rounded-full bg-violet-200/70" />
                    </div>
                  </div>

                  <SubscriptionListSkeleton />
                </div>
              </div>

              {/* Right Column (Desktop Only) */}
              <div className="hidden lg:block w-[375px] shrink-0 space-y-4">
                <SubscriptionHeroCarousel3D variant="desktop-widget" isLoading />
                <MiniSubscriptionCalendarSkeleton />
              </div>
            </div>
          </div>

          <BottomLeftFlowingWaves
            theme="violet"
            gradientPrefix="sub-mobile-loading"
            className="lg:hidden fixed bottom-0 left-0 z-0"
          />
        </div>
      </div>
    </div>
  );
}
