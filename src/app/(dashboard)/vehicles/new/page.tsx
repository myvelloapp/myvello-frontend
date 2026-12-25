import React, { Suspense } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { VehicleFormWizard } from "@/components/vehicles/VehicleFormWizard";
import { BrandLogo } from "@/components/common/BrandLogo";
import { PlanLimitGuard } from "@/components/common/PlanLimitGuard";

export default function NewVehiclePage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout hideHeader isPopup>
          <div className="min-h-[75vh] flex flex-col items-center justify-center gap-4 px-4">
            <BrandLogo theme="vehicle" className="h-9 w-auto" href="/vehicles" />
            <div className="flex items-center gap-2.5 text-sm font-bold text-[#6B0F2B]">
              <span className="w-4 h-4 rounded-full border-2 border-[#881337] border-t-transparent animate-spin" />
              <span>Preparing Garage wizard...</span>
            </div>
          </div>
        </DashboardLayout>
      }
    >
      <PlanLimitGuard module="vehicles" fallbackHref="/vehicles" />
      <VehicleFormWizard />
    </Suspense>
  );
}
