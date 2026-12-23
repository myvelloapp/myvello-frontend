import React, { Suspense } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DocumentFormWizard } from "@/components/documents/DocumentFormWizard";
import { NewDocumentSkeleton } from "@/components/documents/NewDocumentSkeleton";

export default function NewDocumentPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout hideHeader isPopup>
          <NewDocumentSkeleton />
        </DashboardLayout>
      }
    >
      <DocumentFormWizard />
    </Suspense>
  );
}
