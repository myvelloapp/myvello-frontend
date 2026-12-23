"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { EmiDetailSkeleton } from "@/components/emis/EmiDetailSkeleton";

export default function EmiDetailLoading() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      <EmiDetailSkeleton />
    </DashboardLayout>
  );
}
