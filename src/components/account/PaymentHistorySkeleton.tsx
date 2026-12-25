"use client";

import React from "react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

const SKEL_TILE_BGS = [
  "bg-[#E2F4FF]/80",
  "bg-[#E7F8EE]",
  "bg-[#FFF1F2]",
  "bg-[#F3EEFF]",
  "bg-[#E2F4FF]/80",
];

/**
 * Emerald shimmer skeleton matching Mobile 2-Section Payment History rows + Desktop 8-column table (CLS = 0).
 * Pure presentational component with zero heavy imports for instant loading transitions.
 */
export function PaymentHistoryTableSkeleton() {
  const { isDashboardTheme, isSubscriptionTheme, isDocumentTheme, isVehicleTheme } = useWorkspace();

  return (
    <div className="animate-pulse select-none">
      {/* Mobile Unified Transactions Header Skeleton */}
      <div className="sm:hidden px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="space-y-1.5">
          <div
            className={cn(
              "h-4.5 w-26 rounded",
              isDashboardTheme ? "bg-[#141210]/12" : isVehicleTheme ? "bg-[#4A0D1D]/12" : isDocumentTheme ? "bg-amber-950/12" : isSubscriptionTheme ? "bg-violet-950/12" : "bg-emerald-950/12"
            )}
          />
          <div
            className={cn(
              "h-3 w-32 rounded",
              isDashboardTheme ? "bg-[#141210]/8" : isVehicleTheme ? "bg-[#4A0D1D]/8" : isDocumentTheme ? "bg-amber-950/8" : isSubscriptionTheme ? "bg-violet-950/8" : "bg-emerald-950/8"
            )}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div
            className={cn(
              "w-9.5 h-9.5 rounded-full border border-slate-200/80",
              isDashboardTheme ? "bg-[#FAF8F4]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#F8FCFA]"
            )}
          />
          <div
            className={cn(
              "w-9.5 h-9.5 rounded-full border border-slate-200/80",
              isDashboardTheme ? "bg-[#FAF8F4]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#F8FCFA]"
            )}
          />
          <div
            className={cn(
              "w-9.5 h-9.5 rounded-full border",
              isDashboardTheme ? "bg-[#F4F1EB] border-[#DFD8C8]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DDD6FE]" : "bg-[#E9F9EF] border-[#CBEFE0]"
            )}
          />
        </div>
      </div>

      {/* Desktop Transactions Header Skeleton */}
      <div className="hidden sm:flex px-6 pt-3.5 pb-2 items-center justify-between gap-2">
        <div
          className={cn(
            "h-4.5 w-26 rounded",
            isDashboardTheme ? "bg-[#141210]/12" : isVehicleTheme ? "bg-[#4A0D1D]/12" : isDocumentTheme ? "bg-amber-950/12" : isSubscriptionTheme ? "bg-violet-950/12" : "bg-emerald-950/12"
          )}
        />
        <div
          className={cn(
            "h-3.5 w-28 rounded",
            isDashboardTheme ? "bg-[#141210]/8" : isVehicleTheme ? "bg-[#4A0D1D]/8" : isDocumentTheme ? "bg-amber-950/8" : isSubscriptionTheme ? "bg-violet-950/8" : "bg-emerald-950/8"
          )}
        />
      </div>

      {/* Year Divider Skeleton */}
      <div className="md:hidden flex items-center gap-2.5 px-4 pt-2 pb-1">
        <div
          className={cn(
            "h-3 w-10 rounded",
            isDashboardTheme ? "bg-[#141210]/10" : isVehicleTheme ? "bg-[#4A0D1D]/10" : isDocumentTheme ? "bg-amber-950/10" : isSubscriptionTheme ? "bg-violet-950/10" : "bg-emerald-950/10"
          )}
        />
        <div className="h-px flex-1 bg-slate-100" />
      </div>

      {/* Mobile Clean Row Skeletons (2-section full-width geometry) */}
      <div className="block md:hidden divide-y divide-slate-100">
        {SKEL_TILE_BGS.map((tileBg, i) => (
          <div key={i} className="px-4 py-3 space-y-2">
            <div className="flex items-center gap-3">
              <div className={cn("w-[54px] h-[46px] rounded-[14px] shrink-0", tileBg)} />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={cn(
                      "h-4 w-3/5 rounded",
                      isDashboardTheme ? "bg-[#141210]/12" : isVehicleTheme ? "bg-[#4A0D1D]/12" : isDocumentTheme ? "bg-amber-950/12" : isSubscriptionTheme ? "bg-violet-950/12" : "bg-emerald-950/12"
                    )}
                  />
                  <div
                    className={cn(
                      "h-4 w-14 rounded shrink-0",
                      isDashboardTheme ? "bg-[#141210]/14" : isVehicleTheme ? "bg-[#4A0D1D]/14" : isDocumentTheme ? "bg-amber-950/14" : isSubscriptionTheme ? "bg-violet-950/14" : "bg-emerald-950/14"
                    )}
                  />
                </div>
                <div
                  className={cn(
                    "h-3 w-36 rounded",
                    isDashboardTheme ? "bg-[#141210]/8" : isVehicleTheme ? "bg-[#4A0D1D]/8" : isDocumentTheme ? "bg-amber-950/8" : isSubscriptionTheme ? "bg-violet-950/8" : "bg-emerald-950/8"
                  )}
                />
              </div>
            </div>
            <div
              className={cn(
                "h-3 w-5/6 rounded",
                isDashboardTheme ? "bg-[#141210]/[0.06]" : isVehicleTheme ? "bg-[#4A0D1D]/[0.06]" : isDocumentTheme ? "bg-amber-950/[0.06]" : isSubscriptionTheme ? "bg-violet-950/[0.06]" : "bg-emerald-950/[0.06]"
              )}
            />
            <div className="flex items-center justify-between gap-2">
              <div className="h-4 w-32 rounded-full bg-slate-100" />
              <div
                className={cn(
                  "h-3 w-12 rounded",
                  isDashboardTheme ? "bg-[#F4F1EB]" : isVehicleTheme ? "bg-[#FCEEF1]" : isDocumentTheme ? "bg-[#FFF3EB]" : isSubscriptionTheme ? "bg-[#EFE7FE]" : "bg-[#E7F8EE]"
                )}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table Skeleton */}
      <div className="hidden md:block w-full max-w-full min-w-0 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr
              className={cn(
                "border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider",
                isDashboardTheme ? "bg-[#FAF8F4]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#FAFCFB]"
              )}
            >
              <th className="py-3.5 px-5">Loan &amp; Creditor</th>
              <th className="py-3.5 px-4">Instalment</th>
              <th className="py-3.5 px-4">Date</th>
              <th className="py-3.5 px-4">Amount Paid</th>
              <th className="py-3.5 px-4">Method</th>
              <th className="py-3.5 px-4">Ref / UTR</th>
              <th className="py-3.5 px-4 text-center">Status</th>
              <th className="py-3.5 px-5 text-right">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100/90">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <tr key={i}>
                <td className="py-3.5 px-5">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "w-[54px] h-[46px] rounded-[14px] shrink-0",
                        SKEL_TILE_BGS[i % SKEL_TILE_BGS.length]
                      )}
                    />
                    <div className="space-y-1.5">
                      <div
                        className={cn(
                          "h-4 w-36 rounded",
                          isDashboardTheme ? "bg-[#141210]/12" : isVehicleTheme ? "bg-[#4A0D1D]/12" : isDocumentTheme ? "bg-amber-950/12" : isSubscriptionTheme ? "bg-violet-950/12" : "bg-emerald-950/12"
                        )}
                      />
                      <div
                        className={cn(
                          "h-3 w-28 rounded",
                          isDashboardTheme ? "bg-[#141210]/8" : isVehicleTheme ? "bg-[#4A0D1D]/8" : isDocumentTheme ? "bg-amber-950/8" : isSubscriptionTheme ? "bg-violet-950/8" : "bg-emerald-950/8"
                        )}
                      />
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <div
                    className={cn(
                      "h-5 w-10 rounded-full",
                      isDashboardTheme ? "bg-[#141210]/[0.06]" : isVehicleTheme ? "bg-[#4A0D1D]/[0.06]" : isDocumentTheme ? "bg-amber-950/[0.06]" : isSubscriptionTheme ? "bg-violet-950/[0.06]" : "bg-emerald-950/[0.06]"
                    )}
                  />
                </td>
                <td className="py-3.5 px-4">
                  <div
                    className={cn(
                      "h-4 w-24 rounded",
                      isDashboardTheme ? "bg-[#141210]/8" : isVehicleTheme ? "bg-[#4A0D1D]/8" : isDocumentTheme ? "bg-amber-950/8" : isSubscriptionTheme ? "bg-violet-950/8" : "bg-emerald-950/8"
                    )}
                  />
                </td>
                <td className="py-3.5 px-4">
                  <div
                    className={cn(
                      "h-4 w-20 rounded",
                      isDashboardTheme ? "bg-[#141210]/14" : isVehicleTheme ? "bg-[#4A0D1D]/14" : isDocumentTheme ? "bg-amber-950/14" : isSubscriptionTheme ? "bg-violet-950/14" : "bg-emerald-950/14"
                    )}
                  />
                </td>
                <td className="py-3.5 px-4">
                  <div
                    className={cn(
                      "h-5 w-22 rounded-full",
                      isDashboardTheme ? "bg-[#F4F1EB]" : isVehicleTheme ? "bg-[#FCEEF1]" : isDocumentTheme ? "bg-[#FFF3EB]" : isSubscriptionTheme ? "bg-[#EFE7FE]" : "bg-[#E7F8EE]"
                    )}
                  />
                </td>
                <td className="py-3.5 px-4">
                  <div
                    className={cn(
                      "h-6 w-26 rounded-full",
                      isDashboardTheme ? "bg-[#141210]/[0.05]" : isVehicleTheme ? "bg-[#4A0D1D]/[0.05]" : isDocumentTheme ? "bg-amber-950/[0.05]" : isSubscriptionTheme ? "bg-violet-950/[0.05]" : "bg-emerald-950/[0.05]"
                    )}
                  />
                </td>
                <td className="py-3.5 px-4 text-center">
                  <div
                    className={cn(
                      "h-5 w-16 rounded-full mx-auto",
                      isDashboardTheme ? "bg-[#F4F1EB]" : isVehicleTheme ? "bg-[#FCEEF1]" : isDocumentTheme ? "bg-[#FFF3EB]" : isSubscriptionTheme ? "bg-[#EFE7FE]" : "bg-[#E7F8EE]"
                    )}
                  />
                </td>
                <td className="py-3.5 px-5 text-right">
                  <div
                    className={cn(
                      "h-7.5 w-20 rounded-full ml-auto",
                      isDashboardTheme ? "bg-[#F4F1EB]" : isVehicleTheme ? "bg-[#FCEEF1]" : isDocumentTheme ? "bg-[#FFF3EB]" : isSubscriptionTheme ? "bg-[#EFE7FE]" : "bg-[#E7F8EE]"
                    )}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Full-page Payment History shimmer skeleton matching standalone mobile & desktop headers (CLS = 0).
 */
export function PaymentHistorySkeleton() {
  const { isDashboardTheme, isSubscriptionTheme, isDocumentTheme, isVehicleTheme } = useWorkspace();

  return (
    <div className="relative w-full max-w-full min-w-0 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none min-h-dvh">
      <div className="relative z-10 w-full max-w-[1360px] mx-auto space-y-4 sm:space-y-5 animate-pulse min-w-0">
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
                "h-5 w-32 rounded-lg",
                isDashboardTheme ? "bg-[#141210]/12" : isVehicleTheme ? "bg-[#4A0D1D]/12" : isDocumentTheme ? "bg-amber-950/12" : isSubscriptionTheme ? "bg-violet-950/12" : "bg-emerald-950/12"
              )}
            />
          </div>
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "hidden sm:block w-10 h-10 rounded-[14px]",
                isDashboardTheme ? "bg-[#F4F1EB]" : isVehicleTheme ? "bg-[#FCEEF1]" : isDocumentTheme ? "bg-[#FFF3EB]" : isSubscriptionTheme ? "bg-[#EFE7FE]" : "bg-[#E7F8EE]"
              )}
            />
            <div
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 border shadow-2xs",
                isDashboardTheme ? "border-[#E7E5E0]" : isVehicleTheme ? "border-[#F7E5E9]" : isDocumentTheme ? "border-amber-100/80" : isSubscriptionTheme ? "border-violet-100/80" : "border-emerald-100/80"
              )}
            />
          </div>
        </div>

        {/* Desktop Header Skeleton */}
        <div className="hidden lg:flex items-center justify-between gap-4 lg:pb-1">
          <div
            className={cn(
              "h-8 w-48 rounded-xl",
              isDashboardTheme ? "bg-[#141210]/12" : isVehicleTheme ? "bg-[#4A0D1D]/12" : isDocumentTheme ? "bg-amber-950/12" : isSubscriptionTheme ? "bg-violet-950/12" : "bg-emerald-950/12"
            )}
          />
          <div className="flex items-center gap-2.5">
            <div
              className={cn(
                "h-10 w-28 bg-white/95 border rounded-full",
                isDashboardTheme ? "border-[#E7E5E0]" : isVehicleTheme ? "border-[#F7E5E9]" : isDocumentTheme ? "border-amber-100/80" : isSubscriptionTheme ? "border-violet-100/80" : "border-emerald-100/80"
              )}
            />
            <div
              className={cn(
                "h-10 w-32 rounded-full",
                isDashboardTheme ? "bg-[#F4F1EB]" : isVehicleTheme ? "bg-[#FCEEF1]" : isDocumentTheme ? "bg-[#FFF3EB]" : isSubscriptionTheme ? "bg-[#EFE7FE]" : "bg-[#E7F8EE]"
              )}
            />
          </div>
        </div>

        {/* Unified White Ledger Card Skeleton */}
        <div
          className={cn(
            "w-full max-w-full min-w-0 bg-white rounded-[22px] border border-slate-200/75 overflow-hidden",
            isDashboardTheme ? "shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]" : isVehicleTheme ? "shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]" : isDocumentTheme ? "shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]" : isSubscriptionTheme ? "shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]" : "shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]"
          )}
        >
          {/* Desktop Unified Toolbar Skeleton (Mobile uses unified Transactions header inside table skeleton) */}
          <div className="hidden sm:flex px-5 py-3.5 border-b border-slate-100 items-center justify-between gap-2">
            <div
              className={cn(
                "h-9.5 flex-1 max-w-md border rounded-full",
                isDashboardTheme ? "bg-[#FAF8F4] border-[#E7E5E0]" : isVehicleTheme ? "bg-[#FDF6F7] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFFBF5] border-amber-100/70" : isSubscriptionTheme ? "bg-[#FAF8FE] border-violet-100/70" : "bg-[#F8FCFA] border-emerald-100/70"
              )}
            />
            <div className="flex items-center gap-2 shrink-0">
              <div
                className={cn(
                  "h-9.5 w-28 border rounded-full",
                  isDashboardTheme ? "bg-[#FAF8F4] border-[#E7E5E0]" : isVehicleTheme ? "bg-[#FDF6F7] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFFBF5] border-amber-100/70" : isSubscriptionTheme ? "bg-[#FAF8FE] border-violet-100/70" : "bg-[#F8FCFA] border-emerald-100/70"
                )}
              />
              <div
                className={cn(
                  "h-9.5 w-28 border rounded-full",
                  isDashboardTheme ? "bg-[#FAF8F4] border-[#E7E5E0]" : isVehicleTheme ? "bg-[#FDF6F7] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFFBF5] border-amber-100/70" : isSubscriptionTheme ? "bg-[#FAF8FE] border-violet-100/70" : "bg-[#F8FCFA] border-emerald-100/70"
                )}
              />
            </div>
          </div>

          <PaymentHistoryTableSkeleton />
        </div>
      </div>
    </div>
  );
}
