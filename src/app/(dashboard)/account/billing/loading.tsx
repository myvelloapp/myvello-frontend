import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BillingPageSkeleton } from "@/components/account/BillingSkeleton";

export default function AccountBillingLoading() {
  return (
    <DashboardLayout>
      <BillingPageSkeleton />
    </DashboardLayout>
  );
}
