import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { VehicleStatCardRow } from "@/components/vehicles/VehicleStatCardRow";
import { VehicleListSkeleton } from "@/components/vehicles/VehicleListSkeleton";
import { TopRightFlowingWaves } from "@/components/layout/AppWaveBackground";

export default function VehiclesLoading() {
  return (
    <DashboardLayout>
      <TopRightFlowingWaves
        theme="maroon"
        gradientPrefix="vehicle-mobile-loading"
        className="lg:hidden fixed top-0 right-0 z-0"
      />
      <div className="relative z-10 mx-auto max-w-[1360px] px-3.5 sm:px-6 lg:px-8 xl:px-10 py-5 sm:py-6">
        <div className="flex flex-col lg:flex-row gap-5 xl:gap-6 items-start">
          {/* Main Left Column */}
          <div className="flex-1 min-w-0 w-full space-y-4 sm:space-y-5">
            <div className="flex items-center gap-3 animate-pulse">
              <div className="h-7 sm:h-8 w-40 rounded-lg bg-[#F7E5E9]" />
              <div className="h-6 w-28 rounded-full bg-[#FCEEF1] border border-[#F7E5E9]" />
            </div>

            <VehicleStatCardRow isLoading={true} />

            <div className="flex items-center justify-between gap-2 animate-pulse pt-1">
              <div className="h-6 w-36 rounded-lg bg-[#F7E5E9]/85" />
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-white border border-[#F7E5E9]" />
                <div className="w-9 h-9 rounded-full bg-white border border-[#F7E5E9]" />
                <div className="hidden sm:block h-9 w-32 rounded-full bg-[#881337]/20" />
              </div>
            </div>

            <VehicleListSkeleton count={6} />
          </div>

          {/* Desktop Right Rail */}
          <div className="hidden lg:block w-[375px] shrink-0 space-y-4 animate-pulse">
            <div className="h-[220px] rounded-[24px] bg-gradient-to-br from-[#881337]/40 via-[#6B0F2B]/35 to-[#4A0D1D]/30 border border-[#F7E5E9]" />
            <div className="h-[340px] rounded-[22px] bg-white border border-[#F7E5E9] shadow-[0_12px_34px_-8px_rgba(74,13,29,0.08)]" />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
