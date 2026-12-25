"use client";

import React from "react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

/**
 * Lightweight inline Settings shimmer skeleton matching Key-Value rows & Security & Vault (CLS = 0).
 */
export function SettingsSkeleton() {
  const { isDashboardTheme, isSubscriptionTheme, isDocumentTheme, isVehicleTheme } = useWorkspace();

  return (
    <div className="select-none animate-pulse">
      {/* Inline Key-Value Form Rows */}
      <div className="divide-y divide-slate-100 px-4 sm:px-6">
        {[
          { labelW: "w-20", valW: "w-28 sm:w-40" },
          { labelW: "w-14", valW: "w-40 sm:w-52" },
          { labelW: "w-18", valW: "w-20 sm:w-24" },
          { labelW: "w-20", valW: "w-36 sm:w-48" },
        ].map((row, idx) => (
          <div key={idx} className="min-h-[52px] py-3 flex items-center justify-between gap-4">
            <div
              className={cn(
                "h-3.5 rounded",
                isDashboardTheme ? "bg-[#141210]/10" : isVehicleTheme ? "bg-[#4A0D1D]/10" : isDocumentTheme ? "bg-amber-950/10" : isSubscriptionTheme ? "bg-violet-950/10" : "bg-emerald-950/10",
                row.labelW
              )}
            />
            <div
              className={cn(
                "h-4 rounded",
                isDashboardTheme ? "bg-[#141210]/12" : isVehicleTheme ? "bg-[#4A0D1D]/12" : isDocumentTheme ? "bg-amber-950/12" : isSubscriptionTheme ? "bg-violet-950/12" : "bg-emerald-950/12",
                row.valW
              )}
            />
          </div>
        ))}
      </div>

      {/* Security & Vault Rows */}
      <div className="border-t border-slate-100 px-4 sm:px-6 py-4 sm:py-5 space-y-3">
        <div
          className={cn(
            "h-4.5 w-32 rounded",
            isDashboardTheme ? "bg-[#141210]/14" : isVehicleTheme ? "bg-[#4A0D1D]/14" : isDocumentTheme ? "bg-amber-950/14" : isSubscriptionTheme ? "bg-violet-950/14" : "bg-emerald-950/14"
          )}
        />
        <div className="space-y-3 pt-1">
          {[
            {
              tileBg: isDashboardTheme ? "bg-[#F4F1EB] border border-[#DFD8C8]" : isVehicleTheme ? "bg-[#FCEEF1] border border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] border border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] border border-[#DDD6FE]" : "bg-[#E9F9EF] border border-[#CBEFE0]",
              titleW: "w-28",
              subW: "w-36",
            },
            { tileBg: "bg-rose-50 border border-rose-200/75", titleW: "w-26", subW: "w-44" },
          ].map((item, idx) => (
            <div key={idx} className="flex items-center justify-between gap-3 py-1">
              <div className="flex items-center gap-3 min-w-0">
                <div className={cn("w-10 h-10 rounded-[12px] shrink-0", item.tileBg)} />
                <div className="space-y-1.5">
                  <div
                    className={cn(
                      "h-3.5 rounded",
                      isDashboardTheme ? "bg-[#141210]/12" : isVehicleTheme ? "bg-[#4A0D1D]/12" : isDocumentTheme ? "bg-amber-950/12" : isSubscriptionTheme ? "bg-violet-950/12" : "bg-emerald-950/12",
                      item.titleW
                    )}
                  />
                  <div
                    className={cn(
                      "h-3 rounded",
                      isDashboardTheme ? "bg-[#141210]/8" : isVehicleTheme ? "bg-[#4A0D1D]/8" : isDocumentTheme ? "bg-amber-950/8" : isSubscriptionTheme ? "bg-violet-950/8" : "bg-emerald-950/8",
                      item.subW
                    )}
                  />
                </div>
              </div>
              <div
                className={cn(
                  "w-5 h-4 rounded-full shrink-0",
                  isDashboardTheme ? "bg-[#141210]/[0.06]" : isVehicleTheme ? "bg-[#4A0D1D]/[0.06]" : isDocumentTheme ? "bg-amber-950/[0.06]" : isSubscriptionTheme ? "bg-violet-950/[0.06]" : "bg-emerald-950/[0.06]"
                )}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Responsive Account hub shimmer skeleton matching mobile & desktop geometry (CLS = 0).
 * Pure presentational component with zero heavy imports for instant route transitions.
 */
export function AccountSkeleton() {
  const { isDashboardTheme, isSubscriptionTheme, isDocumentTheme, isVehicleTheme } = useWorkspace();

  return (
    <div className="relative pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none min-h-dvh">
      <div className="relative z-10 max-w-[1360px] mx-auto space-y-3.5 sm:space-y-4 animate-pulse">
        {/* Mobile Header Skeleton */}
        <div className="lg:hidden flex items-center justify-between gap-2.5 pb-0.5">
          <div className="flex items-center gap-2.5">
            <div
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 border shadow-2xs",
                isDashboardTheme ? "border-[#E7E5E0]" : isVehicleTheme ? "border-[#F7E5E9]" : isDocumentTheme ? "border-amber-100/80" : isSubscriptionTheme ? "border-violet-100/80" : "border-emerald-100/80"
              )}
            />
            <div
              className={cn(
                "h-5 w-20 rounded-lg",
                isDashboardTheme ? "bg-[#141210]/12" : isVehicleTheme ? "bg-[#4A0D1D]/12" : isDocumentTheme ? "bg-amber-950/12" : isSubscriptionTheme ? "bg-violet-950/12" : "bg-emerald-950/12"
              )}
            />
          </div>
          <div
            className={cn(
              "w-10 h-10 rounded-[14px] bg-white/95 border shadow-2xs",
              isDashboardTheme ? "border-[#E7E5E0]" : isVehicleTheme ? "border-[#F7E5E9]" : isDocumentTheme ? "border-amber-100/80" : isSubscriptionTheme ? "border-violet-100/80" : "border-emerald-100/80"
            )}
          />
        </div>

        {/* Desktop Heading Skeleton */}
        <div
          className={cn(
            "hidden lg:block h-8 w-32 rounded-xl",
            isDashboardTheme ? "bg-[#141210]/12" : isVehicleTheme ? "bg-[#4A0D1D]/12" : isDocumentTheme ? "bg-amber-950/12" : isSubscriptionTheme ? "bg-violet-950/12" : "bg-emerald-950/12"
          )}
        />

        {/* Common Profile Hero Card Skeleton */}
        <div
          className={cn(
            "bg-white rounded-[22px] border border-slate-200/75 p-4 sm:p-5",
            isDashboardTheme ? "shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]" : isVehicleTheme ? "shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]" : isDocumentTheme ? "shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]" : isSubscriptionTheme ? "shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]" : "shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]"
          )}
        >
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div
              className={cn(
                "relative w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full ring-2 shrink-0",
                isDashboardTheme ? "bg-[#F4F1EB] ring-amber-500/15" : isVehicleTheme ? "bg-[#FCEEF1] ring-[#881337]/15" : isDocumentTheme ? "bg-[#FFF3EB] ring-orange-500/15" : isSubscriptionTheme ? "bg-[#EFE7FE] ring-violet-500/15" : "bg-[#E7F8EE] ring-emerald-500/15"
              )}
            >
              <span
                className={cn(
                  "absolute right-0 -bottom-1 w-6.5 h-6.5 rounded-full border-2 border-white",
                  isDashboardTheme ? "bg-[#DFD8C8]" : isVehicleTheme ? "bg-[#ECCBD4]" : isDocumentTheme ? "bg-[#FED7AA]" : isSubscriptionTheme ? "bg-[#DDD6FE]" : "bg-[#D8F4E3]"
                )}
              />
            </div>
            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <div
                  className={cn(
                    "h-5 w-28 rounded-md",
                    isDashboardTheme ? "bg-[#141210]/14" : isVehicleTheme ? "bg-[#4A0D1D]/14" : isDocumentTheme ? "bg-amber-950/14" : isSubscriptionTheme ? "bg-violet-950/14" : "bg-emerald-950/14"
                  )}
                />
                <div
                  className={cn(
                    "h-5 w-26 rounded-full border",
                    isDashboardTheme ? "bg-[#F4F1EB] border-[#DFD8C8]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DBC9FA]" : "bg-[#E9F9EF] border-[#9ADBB8]"
                  )}
                />
              </div>
              <div
                className={cn(
                  "h-3.5 w-44 max-w-full rounded",
                  isDashboardTheme ? "bg-[#141210]/8" : isVehicleTheme ? "bg-[#4A0D1D]/8" : isDocumentTheme ? "bg-amber-950/8" : isSubscriptionTheme ? "bg-violet-950/8" : "bg-emerald-950/8"
                )}
              />
              <div
                className={cn(
                  "h-3 w-32 rounded",
                  isDashboardTheme ? "bg-[#141210]/[0.06]" : isVehicleTheme ? "bg-[#4A0D1D]/[0.06]" : isDocumentTheme ? "bg-amber-950/[0.06]" : isSubscriptionTheme ? "bg-violet-950/[0.06]" : "bg-emerald-950/[0.06]"
                )}
              />
            </div>
          </div>
        </div>

        {/* Unified Tabbed Card Skeleton */}
        <div
          className={cn(
            "bg-white rounded-[22px] border border-slate-200/75 overflow-hidden",
            isDashboardTheme ? "shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]" : isVehicleTheme ? "shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]" : isDocumentTheme ? "shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]" : isSubscriptionTheme ? "shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]" : "shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]"
          )}
        >
          <div className="px-4 sm:px-6 pt-3 sm:pt-3.5 pb-2.5 border-b border-slate-100 flex items-center gap-1.5">
            <div
              className={cn(
                "h-8 w-20 rounded-full border",
                isDashboardTheme ? "bg-[#F4F1EB] border-[#DFD8C8]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DBC9FA]" : "bg-[#E9F9EF] border-[#9ADBB8]"
              )}
            />
            <div
              className={cn(
                "h-8 w-32 rounded-full",
                isDashboardTheme ? "bg-[#141210]/[0.04]" : isVehicleTheme ? "bg-[#4A0D1D]/[0.04]" : isDocumentTheme ? "bg-amber-950/[0.04]" : isSubscriptionTheme ? "bg-violet-950/[0.04]" : "bg-emerald-950/[0.04]"
              )}
            />
          </div>

          <SettingsSkeleton />
        </div>

        {/* Bottom Log Out Card Skeleton */}
        <div
          className={cn(
            "h-[52px] rounded-[20px] bg-white border border-slate-200/75 flex items-center justify-center",
            isDashboardTheme ? "shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]" : isVehicleTheme ? "shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]" : isDocumentTheme ? "shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]" : isSubscriptionTheme ? "shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]" : "shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]"
          )}
        >
          <div className="h-4 w-20 rounded bg-rose-200/70" />
        </div>
      </div>
    </div>
  );
}
