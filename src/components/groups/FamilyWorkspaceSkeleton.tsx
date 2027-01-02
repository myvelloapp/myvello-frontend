"use client";

import React from "react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

const FEATURE_CARD_SKELS = [
  {
    card: "bg-gradient-to-br from-[#FCEEF1]/95 via-[#FFF7F8] to-[#FFFFFF] border-[#F2CFD7]",
    title: "bg-[#4A0D1D]/15",
    count: "bg-[#4A0D1D]/12",
    sub: "bg-[#881337]/20",
    art: "bg-[#881337]/15",
  },
  {
    card: "bg-gradient-to-br from-[#DCF7EA]/90 via-[#F1FBF5] to-[#FFFFFF] border-[#CBEFE0]",
    title: "bg-[#02361B]/15",
    count: "bg-[#02361B]/12",
    sub: "bg-emerald-700/20",
    art: "bg-emerald-500/15",
  },
  {
    card: "bg-gradient-to-br from-[#EFE7FE]/90 via-[#F7F3FF] to-[#FFFFFF] border-[#E3D7FC]",
    title: "bg-[#1E1042]/15",
    count: "bg-[#1E1042]/12",
    sub: "bg-violet-600/20",
    art: "bg-violet-500/15",
  },
  {
    card: "bg-gradient-to-br from-[#FFF3EB]/95 via-[#FFFBF0] to-[#FFFFFF] border-[#FCE8B8]",
    title: "bg-[#451A03]/15",
    count: "bg-[#451A03]/12",
    sub: "bg-amber-700/20",
    art: "bg-amber-500/15",
  },
];

const ROW_BADGE_SKELS = [
  { badge: "bg-[#FCEEF1] border-[#F2CFD7]", amount: "bg-amber-700/20" },
  { badge: "bg-[#E7F8EE] border-[#CBEFE0]", amount: "bg-[#02361B]/15" },
  { badge: "bg-[#F3EEFF] border-[#E3D7FC]", amount: "bg-[#1E1042]/15" },
  { badge: "bg-[#FFF3EB] border-[#FCE8B8]", amount: "bg-[#451A03]/12" },
  { badge: "bg-[#E7F8EE] border-[#CBEFE0]", amount: "bg-[#02361B]/15" },
];

interface FamilyWorkspaceSkeletonProps {
  embedded?: boolean;
}

/**
 * Color-coded 1:1 shimmer skeleton matching /family mobile & desktop layout
 * across all 5 themes (Obsidian/Gold, Maroon, Emerald, Violet, Amber).
 */
export function FamilyWorkspaceSkeleton({
  embedded = false,
}: FamilyWorkspaceSkeletonProps) {
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } =
    useWorkspace();
  const pickTheme = <T,>(emi: T, sub: T, doc: T, veh?: T, obs?: T): T =>
    isDashboardTheme && obs !== undefined
      ? obs
      : isVehicleTheme && veh !== undefined
      ? veh
      : isDocumentTheme
      ? doc
      : isSubscriptionTheme
      ? sub
      : emi;

  return (
    <div className="flex flex-col gap-4 sm:gap-5 animate-pulse select-none">
      {/* Mobile Header Skeleton */}
      <div className="lg:hidden flex items-center justify-between gap-3 pb-1">
        <div className="flex items-center gap-3 min-w-0">
          {!embedded && (
            <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-white/80 shadow-2xs shrink-0" />
          )}
          <div
            className={cn(
              "h-5 w-24 rounded-lg",
              pickTheme(
                "bg-emerald-950/15",
                "bg-violet-950/15",
                "bg-amber-950/15",
                "bg-[#4A0D1D]/15",
                "bg-[#141210]/15"
              )
            )}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div
            className={cn(
              "w-10 h-10 rounded-[14px] border",
              pickTheme(
                "bg-[#0B8F3B]/35 border-[#0B8F3B]/20",
                "bg-[#6D28D9]/35 border-[#6D28D9]/20",
                "bg-[#EA580C]/35 border-[#EA580C]/20",
                "bg-[#881337]/35 border-[#881337]/20",
                "bg-[#B45309]/35 border-[#B45309]/20"
              )
            )}
          />
          <div
            className={cn(
              "w-10 h-10 rounded-[14px] border",
              pickTheme(
                "bg-[#024D27]/28 border-[#024D27]/15",
                "bg-[#2E1065]/28 border-[#2E1065]/15",
                "bg-[#7C2D12]/28 border-[#7C2D12]/15",
                "bg-[#4A0D1D]/28 border-[#4A0D1D]/15",
                "bg-[#141210]/28 border-[#141210]/15"
              )
            )}
          />
        </div>
      </div>

      {/* Desktop Header Skeleton */}
      <div className="hidden lg:flex items-center justify-between gap-4 lg:pb-1">
        <div
          className={cn(
            "h-8 w-40 rounded-xl",
            pickTheme(
              "bg-emerald-950/15",
              "bg-violet-950/15",
              "bg-amber-950/15",
              "bg-[#4A0D1D]/15",
              "bg-[#141210]/15"
            )
          )}
        />
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className={cn(
              "h-10 w-32 rounded-xl",
              pickTheme(
                "bg-[#0B8F3B]/35",
                "bg-[#6D28D9]/35",
                "bg-[#EA580C]/35",
                "bg-[#881337]/35",
                "bg-[#B45309]/35"
              )
            )}
          />
          <div
            className={cn(
              "h-10 w-36 rounded-xl",
              pickTheme(
                "bg-[#024D27]/28",
                "bg-[#2E1065]/28",
                "bg-[#7C2D12]/28",
                "bg-[#4A0D1D]/28",
                "bg-[#141210]/28"
              )
            )}
          />
        </div>
      </div>

      {/* Top 4 Feature Category Cards Skeleton (Matches Garage / EMI / Sub / Doc 1:1) */}
      <div className="flex gap-2.5 sm:gap-3.5 overflow-hidden -mx-3.5 px-3.5 pt-1 pb-2 -mt-1 sm:mx-0 sm:px-0 sm:pt-0.5 sm:pb-1.5 lg:grid lg:grid-cols-4 lg:gap-4 lg:py-0 lg:mt-0">
        {FEATURE_CARD_SKELS.map((style, idx) => (
          <div
            key={idx}
            className={cn(
              "shrink-0 w-[42.2vw] min-w-[158px] max-w-[235px] sm:w-[220px] sm:max-w-none lg:w-full",
              "rounded-[18px] sm:rounded-[20px] border-[1.5px] px-3 py-2.5 sm:px-4 sm:py-3 min-h-[90px] sm:min-h-[104px] flex flex-col justify-between shadow-2xs",
              style.card
            )}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className={cn("h-3.5 sm:h-4 w-20 sm:w-24 rounded-md", style.title)} />
              <div className="w-6 h-6 sm:w-6.5 sm:h-6.5 rounded-full bg-white/95 border border-white shadow-2xs shrink-0" />
            </div>
            <div className="mt-1 sm:mt-1.5 flex items-end justify-between gap-1">
              <div className="space-y-1.5 pb-0.5">
                <div className={cn("h-4 w-16 rounded-md", style.count)} />
                <div className={cn("h-2.5 w-11 rounded-md", style.sub)} />
              </div>
              <div className={cn("w-[44px] h-[36px] sm:w-[58px] sm:h-[46px] rounded-xl shrink-0", style.art)} />
            </div>
          </div>
        ))}
      </div>

      {/* Open-Canvas Concept A Bottom Section Skeleton */}
      <div className="space-y-3">
        {/* Filter Pills Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-hidden">
            <div
              className={cn(
                "h-9 w-20 rounded-full shrink-0",
                pickTheme(
                  "bg-[#02361B]/80",
                  "bg-[#1E1042]/80",
                  "bg-[#451A03]/80",
                  "bg-[#4A0D1D]/80",
                  "bg-[#141210]/85"
                )
              )}
            />
            <div className="h-9 w-24 rounded-full bg-white/95 border border-[#EAE3D7] shrink-0" />
            <div className="h-9 w-20 rounded-full bg-white/95 border border-[#EAE3D7] shrink-0" />
            <div className="h-9 w-20 rounded-full bg-white/95 border border-[#EAE3D7] shrink-0" />
            <div className="hidden sm:block h-9 w-24 rounded-full bg-white/95 border border-[#EAE3D7] shrink-0" />
          </div>
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <div className="h-9 w-52 rounded-full bg-white/95 border border-[#EAE3D7]" />
            <div className="h-9 w-36 rounded-full bg-white/95 border border-[#EAE3D7]" />
          </div>
        </div>

        {/* 2-Column Summary Pill Strip + Search Icon */}
        <div className="flex items-center gap-2.5">
          <div className="flex-1 min-w-0 grid grid-cols-2 gap-2.5">
            <div className="h-10 rounded-2xl bg-white/95 border border-[#EAE3D7]" />
            <div className="h-10 rounded-2xl bg-white/95 border border-[#EAE3D7]" />
          </div>
          <div className="lg:hidden w-10 h-10 rounded-2xl bg-white/95 border border-[#EAE3D7] shrink-0" />
        </div>

        {/* Standalone Rounded-2xl Group Cards Skeleton */}
        <div className="space-y-2.5">
          {ROW_BADGE_SKELS.map((row, idx) => (
            <div
              key={idx}
              className="bg-white rounded-[20px] border border-[#EAE3D7] shadow-[0_6px_22px_-10px_rgba(20,18,16,0.08)] px-3.5 sm:px-5 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={cn("w-[42px] h-[42px] rounded-[13px] shrink-0 border", row.badge)} />
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-28 sm:w-36 rounded-md bg-[#E7E0D5]" />
                    <div className="w-5 h-5 rounded-full bg-[#EFE9DF]" />
                    <div className="w-5 h-5 rounded-full bg-[#F5F1EB] border border-[#EAE3D7]" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-3 w-24 rounded-md bg-[#EFE9DF]" />
                    <div className={cn("h-4 w-16 rounded-full border", row.badge)} />
                  </div>
                </div>
              </div>
              <div className="space-y-1.5 text-right shrink-0">
                <div className={cn("h-4 w-16 rounded-md ml-auto", row.amount)} />
                <div className="h-2.5 w-14 rounded-md bg-[#EFE9DF] ml-auto" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
