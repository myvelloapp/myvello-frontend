import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NewSubscriptionSkeleton } from "@/components/subscriptions/NewSubscriptionSkeleton";

export default function AddNewSubscriptionLoading() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      <NewSubscriptionSkeleton />
    </DashboardLayout>
  );
}
