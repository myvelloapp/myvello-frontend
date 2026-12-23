import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AccountSkeleton } from "@/components/account/AccountSkeleton";

export default function SettingsLoading() {
  return (
    <DashboardLayout>
      <AccountSkeleton />
    </DashboardLayout>
  );
}
