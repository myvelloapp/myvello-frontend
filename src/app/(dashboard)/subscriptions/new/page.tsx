"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NewSubscriptionSkeleton } from "@/components/subscriptions/NewSubscriptionSkeleton";
import { SubscriptionFormWizard } from "@/components/subscriptions/SubscriptionFormWizard";
import { PlanLimitGuard } from "@/components/common/PlanLimitGuard";

function AddNewSubscriptionContent() {
  const searchParams = useSearchParams();
  const editParam = searchParams.get("edit");
  const parsedEditId = editParam ? Number(editParam) : undefined;
  const editSubscriptionId =
    parsedEditId && !Number.isNaN(parsedEditId) && parsedEditId > 0
      ? parsedEditId
      : undefined;

  return (
    <>
      <PlanLimitGuard module="subscriptions" fallbackHref="/subscriptions" />
      <SubscriptionFormWizard editSubscriptionId={editSubscriptionId} />
    </>
  );
}

export default function AddNewSubscriptionPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout hideHeader isPopup={true}>
          <NewSubscriptionSkeleton />
        </DashboardLayout>
      }
    >
      <AddNewSubscriptionContent />
    </Suspense>
  );
}
