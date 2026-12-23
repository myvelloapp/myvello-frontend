"use client";

import React from "react";
import {
  SmartDiscoveriesSheet,
  type SmartDiscoveriesSheetProps,
} from "@/components/capture/SmartDiscoveriesSheet";

type SubscriptionDiscoveriesSheetProps = Omit<
  SmartDiscoveriesSheetProps,
  "module" | "theme"
>;

/**
 * Violet-themed Smart Discoveries drawer scoped to Subscriptions.
 */
export function SubscriptionDiscoveriesSheet(
  props: SubscriptionDiscoveriesSheetProps
) {
  return (
    <SmartDiscoveriesSheet
      {...props}
      module="subscription"
      theme="violet"
    />
  );
}
