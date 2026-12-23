"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { GroupDetailSkeleton } from "@/components/groups/GroupDetailSkeleton";

export default function GroupDetailLoading() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      <GroupDetailSkeleton />
    </DashboardLayout>
  );
}
