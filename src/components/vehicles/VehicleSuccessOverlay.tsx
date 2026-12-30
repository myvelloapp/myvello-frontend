"use client";

import React from "react";
import { MyVelloSuccessOverlay } from "@/components/common/MyVelloSuccessOverlay";

interface VehicleSuccessOverlayProps {
  /** Vehicle display title (e.g. "Bajaj Pulsar NS200") */
  vehicleName: string;
  /** Optional formatted plate number (e.g. "KL 10 AB 1234") */
  plateNumber?: string;
  /** True when updating an existing vehicle instead of adding a new one */
  isEdit?: boolean;
  /** Called once the celebration animation finishes (or user taps to continue) */
  onComplete: () => void;
  /** Auto-redirect delay in milliseconds */
  durationMs?: number;
}

/**
 * Full-screen maroon celebratory overlay shown after saving/updating a vehicle.
 * Powered by the unified refined `MyVelloSuccessOverlay`.
 */
export function VehicleSuccessOverlay({
  vehicleName,
  plateNumber = "",
  isEdit = false,
  onComplete,
  durationMs = 1900,
}: VehicleSuccessOverlayProps) {
  const cleanName = vehicleName.trim() || "Your Vehicle";
  const cleanPlate = plateNumber.trim().toUpperCase();

  return (
    <MyVelloSuccessOverlay
      theme="maroon"
      headline={isEdit ? "Vehicle Updated!" : "Vehicle Added!"}
      subtitle={cleanName}
      caption={cleanPlate}
      onComplete={onComplete}
      durationMs={durationMs}
    />
  );
}
