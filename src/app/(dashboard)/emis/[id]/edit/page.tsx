"use client";

import React, { Suspense } from "react";
import { useParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NewEmiSkeleton } from "@/components/emis/NewEmiSkeleton";
import { EmiFormWizard } from "@/components/emis/EmiFormWizard";

function EditEmiContent() {
  const params = useParams();
  const rawId = params?.id;
  const loanId = Number(rawId);

  return <EmiFormWizard editLoanId={loanId} />;
}

export default function EditEmiPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout hideHeader isPopup={true}>
          <NewEmiSkeleton />
        </DashboardLayout>
      }
    >
      <EditEmiContent />
    </Suspense>
  );
}
