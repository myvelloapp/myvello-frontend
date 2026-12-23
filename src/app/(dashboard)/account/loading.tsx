import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AccountSkeleton } from "@/components/account/AccountSkeleton";

export default function AccountLoading() {
  return (
    <DashboardLayout>
      <AccountSkeleton />
    </DashboardLayout>
  );
}
