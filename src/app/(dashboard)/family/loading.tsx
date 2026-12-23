"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { FamilyWorkspaceSkeleton } from "@/components/groups/FamilyWorkspaceSkeleton";

export default function FamilyLoading() {
  return (
    <DashboardLayout>
      <div className="relative pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none min-h-dvh">
        <div className="relative z-10 max-w-[1360px] mx-auto space-y-4 sm:space-y-5">
          <FamilyWorkspaceSkeleton />
        </div>
      </div>
    </DashboardLayout>
  );
}
