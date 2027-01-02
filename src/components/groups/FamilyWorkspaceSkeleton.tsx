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

      {/* Unified Outer Box + Inner Group Cards Skeleton */}
      <div
        className={cn(
          "bg-white rounded-[24px] border overflow-hidden",
          pickTheme(
            "border-emerald-100/65 shadow-[0_6px_24px_-10px_rgba(2,54,27,0.06)]",
            "border-violet-100/65 shadow-[0_6px_24px_-10px_rgba(46,16,101,0.06)]",
            "border-amber-100/65 shadow-[0_6px_24px_-10px_rgba(120,53,15,0.06)]",
            "border-[#F3DDE3]/65 shadow-[0_6px_24px_-10px_rgba(74,13,29,0.06)]",
            "border-[#EAE3D7]/55 shadow-[0_6px_24px_-10px_rgba(20,18,16,0.06)]"
          )
        )}
      >
        <div
          className={cn(
            "px-3 sm:px-5 pt-3 pb-2.5 border-b flex items-center gap-1.5 overflow-hidden",
            pickTheme(
              "border-emerald-100/80",
              "border-violet-100/80",
              "border-amber-100/80",
              "border-[#F3DDE3]",
              "border-[#EFE9DF]"
            )
          )}
        >
          <div
            className={cn(
              "h-8 w-20 sm:w-28 rounded-full border shrink-0 px-2.5 flex items-center justify-between gap-1.5",
              pickTheme(
                "bg-[#E9F9EF] border-[#9ADBB8]",
                "bg-[#EFE7FE] border-[#DBC9FA]",
                "bg-[#FFF3EB] border-orange-200/90",
                "bg-[#FCEEF1] border-[#ECCBD4]",
                "bg-[#F4F1EB] border-[#D8D1C4]"
              )
            )}
          >
            <div className="h-2.5 w-8 sm:w-14 rounded bg-current opacity-20" />
            <div
              className={cn(
                "w-4.5 h-4 rounded-full",
                pickTheme(
                  "bg-[#1C9E30]/50",
                  "bg-[#6D28D9]/50",
                  "bg-[#EA580C]/50",
                  "bg-[#881337]/50",
                  "bg-[#1C1917]/60"
                )
              )}
            />
          </div>
          {["w-20", "w-16", "w-16", "hidden sm:block w-20"].map((wClass, i) => (
            <div
              key={i}
              className={cn(
                "h-8 rounded-full shrink-0",
                wClass,
                pickTheme(
                  "bg-[#EAF5EE]",
                  "bg-[#F3EFFC]",
                  "bg-[#FDF3E3]",
                  "bg-[#F9EDF0]",
                  "bg-[#F5F1EB]"
                )
              )}
            />
          ))}
        </div>
        <div
          className={cn(
            "px-4 sm:px-5 py-2.5 border-b flex items-center justify-between gap-3",
            pickTheme(
              "border-emerald-100/80",
              "border-violet-100/80",
              "border-amber-100/80",
              "border-[#F3DDE3]",
              "border-[#EFE9DF]"
            )
          )}
        >
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "h-4 w-24 rounded-md",
                pickTheme(
                  "bg-emerald-950/15",
                  "bg-violet-950/15",
                  "bg-amber-950/15",
                  "bg-[#4A0D1D]/15",
                  "bg-[#E7E0D5]"
                )
              )}
            />
            <div
              className={cn(
                "h-3 w-28 rounded-md",
                pickTheme(
                  "bg-[#E2F2E8]",
                  "bg-[#EDE6FA]",
                  "bg-[#FBEED9]",
                  "bg-[#F5E4E8]",
                  "bg-[#EFE9DF]"
                )
              )}
            />
          </div>
          <div
            className={cn(
              "sm:hidden w-8 h-8 rounded-full shrink-0",
              pickTheme(
                "bg-[#EAF5EE]",
                "bg-[#F3EFFC]",
                "bg-[#FDF3E3]",
                "bg-[#F9EDF0]",
                "bg-[#F5F1EB]"
              )
            )}
          />
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <div
              className={cn(
                "h-9 w-48 rounded-xl border",
                pickTheme(
                  "bg-[#F6FBF8] border-emerald-100",
                  "bg-[#F9F6FE] border-violet-100",
                  "bg-[#FFFBF4] border-amber-100",
                  "bg-[#FDF6F8] border-[#F3DDE3]",
                  "bg-[#F5F1EB] border-[#EAE3D7]"
                )
              )}
            />
            <div
              className={cn(
                "h-9 w-32 rounded-xl border",
                pickTheme(
                  "bg-[#F6FBF8] border-emerald-100",
                  "bg-[#F9F6FE] border-violet-100",
                  "bg-[#FFFBF4] border-amber-100",
                  "bg-[#FDF6F8] border-[#F3DDE3]",
                  "bg-[#F5F1EB] border-[#EAE3D7]"
                )
              )}
            />
          </div>
        </div>

        {/* Inner Group Cards Well Skeleton */}
        <div
          className={cn(
            "p-3 sm:p-4 space-y-2.5",
            pickTheme(
              "bg-[#F6FBF8]/40",
              "bg-[#F9F6FE]/40",
              "bg-[#FFFBF4]/40",
              "bg-[#FDF6F8]/40",
              "bg-[#FAF8F4]/40"
            )
          )}
        >
          {ROW_BADGE_SKELS.map((row, idx) => (
            <div
              key={idx}
              className={cn(
                "bg-white rounded-[18px] border shadow-[0_2px_10px_-6px_rgba(20,18,16,0.08)] px-3.5 sm:px-4.5 py-3 flex items-center justify-between gap-3",
                pickTheme(
                  "border-emerald-100/60",
                  "border-violet-100/60",
                  "border-amber-100/60",
                  "border-[#F3DDE3]/60",
                  "border-[#EAE3D7]/55"
                )
              )}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={cn("w-[42px] h-[42px] rounded-[13px] shrink-0 border", row.badge)} />
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        "h-4 w-28 sm:w-36 rounded-md",
                        pickTheme(
                          "bg-emerald-950/12",
                          "bg-violet-950/12",
                          "bg-amber-950/12",
                          "bg-[#4A0D1D]/12",
                          "bg-[#E7E0D5]"
                        )
                      )}
                    />
                    <div
                      className={cn(
                        "w-5 h-5 rounded-full",
                        pickTheme(
                          "bg-[#E2F2E8]",
                          "bg-[#EDE6FA]",
                          "bg-[#FBEED9]",
                          "bg-[#F5E4E8]",
                          "bg-[#EFE9DF]"
                        )
                      )}
                    />
                    <div
                      className={cn(
                        "w-5 h-5 rounded-full border",
                        pickTheme(
                          "bg-[#F6FBF8] border-emerald-100",
                          "bg-[#F9F6FE] border-violet-100",
                          "bg-[#FFFBF4] border-amber-100",
                          "bg-[#FDF6F8] border-[#F3DDE3]",
                          "bg-[#F5F1EB] border-[#EAE3D7]"
                        )
                      )}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div
                      className={cn(
                        "h-3 w-24 rounded-md",
                        pickTheme(
                          "bg-[#E2F2E8]",
                          "bg-[#EDE6FA]",
                          "bg-[#FBEED9]",
                          "bg-[#F5E4E8]",
                          "bg-[#EFE9DF]"
                        )
                      )}
                    />
                    <div className={cn("h-4 w-16 rounded-full border", row.badge)} />
                  </div>
                </div>
              </div>
              <div className="space-y-1.5 text-right shrink-0">
                <div className={cn("h-4 w-16 rounded-md ml-auto", row.amount)} />
                <div
                  className={cn(
                    "h-2.5 w-14 rounded-md ml-auto",
                    pickTheme(
                      "bg-[#E2F2E8]",
                      "bg-[#EDE6FA]",
                      "bg-[#FBEED9]",
                      "bg-[#F5E4E8]",
                      "bg-[#EFE9DF]"
                    )
                  )}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
