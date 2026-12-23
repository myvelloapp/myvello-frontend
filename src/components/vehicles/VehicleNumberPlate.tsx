"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface VehicleNumberPlateProps {
  plate: string;
  isCommercial?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Authentic Indian HSRP Number Plate badge:
 * - White background for Private Cars & Two-Wheelers
 * - Yellow background for Commercial Taxis & Goods Vehicles
 */
export function VehicleNumberPlate({
  plate,
  isCommercial = false,
  size = "md",
  className,
}: VehicleNumberPlateProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center overflow-hidden rounded-[7px] border-[1.5px] shadow-[0_2px_6px_-2px_rgba(74,13,29,0.16)] select-all font-mono font-black tracking-wider shrink-0",
        isCommercial
          ? "bg-[#FACC15] border-[#CA8A04] text-[#1C1917]"
          : "bg-white border-slate-300 text-slate-900",
        size === "sm"
          ? "h-6 text-[10px]"
          : size === "lg"
          ? "h-9 text-[14px] sm:text-[15px]"
          : "h-7.5 text-[11.5px]",
        className
      )}
    >
      <span
        className={cn(
          "h-full bg-[#1D4ED8] text-white flex flex-col items-center justify-center font-sans font-black leading-none shrink-0",
          size === "sm" ? "px-1 text-[6px]" : size === "lg" ? "px-1.5 text-[7.5px]" : "px-1 text-[6.5px]"
        )}
      >
        <span>IN</span>
        <span>D</span>
      </span>
      <span
        className={cn(
          "whitespace-nowrap leading-none",
          size === "sm" ? "px-1.5" : size === "lg" ? "px-3" : "px-2"
        )}
      >
        {plate}
      </span>
    </div>
  );
}
