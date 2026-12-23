import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BrandLogo } from "@/components/common/BrandLogo";

export default function VehicleDetailLoading() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      <div className="min-h-[75vh] flex flex-col items-center justify-center gap-4 px-4">
        <BrandLogo theme="vehicle" className="h-10 w-auto" href="/vehicles" />
        <div className="flex items-center gap-2.5 text-sm font-bold text-[#6B0F2B]">
          <span className="w-4 h-4 rounded-full border-2 border-[#881337] border-t-transparent animate-spin" />
          <span>Loading Garage card...</span>
        </div>
      </div>
    </DashboardLayout>
  );
}
