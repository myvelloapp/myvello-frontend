import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NewDocumentSkeleton } from "@/components/documents/NewDocumentSkeleton";

export default function NewDocumentLoading() {
  return (
    <DashboardLayout hideHeader isPopup>
      <NewDocumentSkeleton />
    </DashboardLayout>
  );
}
