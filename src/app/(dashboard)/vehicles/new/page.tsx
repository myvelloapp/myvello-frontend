import React, { Suspense } from "react";
import { VehicleFormWizard } from "@/components/vehicles/VehicleFormWizard";
import { VehicleFormSkeleton } from "@/components/vehicles/VehicleFormSkeleton";
import { PlanLimitGuard } from "@/components/common/PlanLimitGuard";

export default function NewVehiclePage() {
  return (
    <Suspense fallback={<VehicleFormSkeleton />}>
      <PlanLimitGuard module="vehicles" fallbackHref="/vehicles" />
      <VehicleFormWizard />
    </Suspense>
  );
}
