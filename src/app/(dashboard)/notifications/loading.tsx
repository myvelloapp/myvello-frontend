"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotificationsSkeleton } from "@/components/notifications/NotificationsSkeleton";

export default function NotificationsLoading() {
  return (
    <DashboardLayout>
      <NotificationsSkeleton />
    </DashboardLayout>
  );
}
