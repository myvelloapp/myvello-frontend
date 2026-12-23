"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NewEmiSkeleton } from "@/components/emis/NewEmiSkeleton";

export default function AddNewEmiLoading() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      <NewEmiSkeleton />
    </DashboardLayout>
  );
}
