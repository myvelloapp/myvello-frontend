import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { SubscriptionDetailSkeleton } from "@/components/subscriptions/SubscriptionDetailSkeleton";

export default function SubscriptionDetailLoading() {
  return (
    <DashboardLayout hideHeader isPopup={true}>
      <SubscriptionDetailSkeleton />
    </DashboardLayout>
  );
}
