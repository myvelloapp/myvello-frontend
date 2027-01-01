import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { VehicleStatCardRow } from "@/components/vehicles/VehicleStatCardRow";
import { VehicleListSkeleton } from "@/components/vehicles/VehicleListSkeleton";
import { VehicleHeroCarousel3D } from "@/components/vehicles/VehicleHeroCarousel3D";
import { VehicleMiniCalendar } from "@/components/vehicles/VehicleMiniCalendar";
import { TopRightFlowingWaves } from "@/components/layout/AppWaveBackground";

export default function VehiclesLoading() {
  return (
    <DashboardLayout>
      <div className="relative flex flex-col">
        {/* Mobile Sticky 3D Vehicle Hero Carousel Skeleton (Zero layout shift) */}
        <div className="lg:hidden sticky top-0 z-10 shrink-0">
          <VehicleHeroCarousel3D vehicles={[]} isLoading={true} variant="mobile-hero" />
        </div>

        <div className="relative z-20 lg:z-auto flex-1 flex flex-col">
          {/* Overlapping Floating Orb Placeholders on Mobile */}
          <div className="lg:hidden absolute -top-7 left-0 right-0 z-30 px-4 flex items-center justify-end gap-2.5 pointer-events-none">
            <div className="w-11 h-11 rounded-full bg-[#6B0F2B]/35 border border-white/40 animate-pulse" />
            <div className="w-14 h-14 rounded-full bg-[#881337]/40 border border-white/45 animate-pulse" />
          </div>

          <div className="relative flex-1 bg-[#FDF6F7] lg:bg-transparent shadow-[0_-10px_28px_-10px_rgba(74,13,29,0.22)] lg:shadow-none pt-[32px] lg:pt-6 -mb-[calc(5.5rem+env(safe-area-inset-bottom))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:mb-0 lg:pb-0 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none">
            <TopRightFlowingWaves
              theme="maroon"
              gradientPrefix="vehicle-mobile-loading"
              className="lg:hidden top-0 right-0 z-0"
            />

            <div className="relative z-10 max-w-[1360px] mx-auto">
              <div className="flex flex-col lg:flex-row items-start gap-5 lg:gap-6">
                {/* Main Left Column */}
                <div className="flex-1 min-w-0 w-full space-y-3 sm:space-y-4">
                  <div className="flex items-center gap-3 min-h-[32px] animate-pulse">
                    <div className="h-7 sm:h-8 w-36 rounded-lg bg-[#F7E5E9]" />
                    <div className="hidden sm:block h-6 w-28 rounded-full bg-[#FCEEF1] border border-[#F7E5E9]" />
                  </div>

                  <VehicleStatCardRow isLoading={true} />

                  <div className="flex items-center justify-between gap-2 animate-pulse pt-1">
                    <div className="h-6 w-36 rounded-lg bg-[#F7E5E9]/85" />
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-full bg-white border border-[#F7E5E9]" />
                      <div className="w-9 h-9 rounded-full bg-white border border-[#F7E5E9]" />
                      <div className="w-9 h-9 rounded-full bg-white border border-[#F7E5E9]" />
                      <div className="hidden sm:block h-9 w-32 rounded-full bg-[#881337]/20" />
                    </div>
                  </div>

                  <VehicleListSkeleton count={6} />
                </div>

                {/* Desktop Right Rail */}
                <div className="hidden lg:block w-[375px] shrink-0 space-y-4">
                  <VehicleHeroCarousel3D
                    vehicles={[]}
                    isLoading={true}
                    variant="desktop-widget"
                  />
                  <VehicleMiniCalendar vehicles={[]} isLoading={true} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
