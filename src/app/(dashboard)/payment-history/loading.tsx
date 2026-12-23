import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PaymentHistorySkeleton } from "@/components/account/PaymentHistorySkeleton";

export default function PaymentHistoryLoading() {
  return (
    <DashboardLayout>
      <PaymentHistorySkeleton />
    </DashboardLayout>
  );
}
