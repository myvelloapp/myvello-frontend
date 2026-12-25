"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NewEmiSkeleton } from "@/components/emis/NewEmiSkeleton";
import { EmiFormWizard } from "@/components/emis/EmiFormWizard";
import { PlanLimitGuard } from "@/components/common/PlanLimitGuard";

function AddNewEmiContent() {
  const searchParams = useSearchParams();
  const editParam = searchParams.get("edit");
  const parsedEditId = editParam ? Number(editParam) : undefined;
  const editLoanId =
    parsedEditId && !Number.isNaN(parsedEditId) && parsedEditId > 0
      ? parsedEditId
      : undefined;

  return (
    <>
      <PlanLimitGuard module="emis" fallbackHref="/emis" />
      <EmiFormWizard editLoanId={editLoanId} />
    </>
  );
}

export default function AddNewEmiPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout hideHeader isPopup={true}>
          <NewEmiSkeleton />
        </DashboardLayout>
      }
    >
      <AddNewEmiContent />
    </Suspense>
  );
}
