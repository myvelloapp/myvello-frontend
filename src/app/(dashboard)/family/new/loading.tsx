"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NewGroupSkeleton } from "@/components/groups/NewGroupSkeleton";

export default function CreateNewGroupLoading() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      <NewGroupSkeleton />
    </DashboardLayout>
  );
}
