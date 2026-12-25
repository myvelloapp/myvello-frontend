"use client";

import React from "react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

/**
 * High-fidelity shimmer skeleton for the desktop fixed Sidebar.
 * Matches exact dimensions and spacing of Sidebar.tsx (w-64, Brand Header,
 * Workspace Switcher, 3 Nav links, Account Pill, and bottom Install App card)
 * for zero layout shift (CLS = 0).
 */
export function SidebarSkeleton() {
  const { isDashboardTheme, isSubscriptionTheme, isDocumentTheme, isVehicleTheme } = useWorkspace();
  const pickTheme = <T,>(emi: T, sub: T, doc: T, veh?: T, dash?: T): T =>
    isDashboardTheme && dash !== undefined
      ? dash
      : isVehicleTheme && veh !== undefined
      ? veh
      : isDocumentTheme
      ? doc
      : isSubscriptionTheme
      ? sub
      : emi;

  return (
    <aside
      aria-hidden="true"
      className="hidden lg:flex w-64 flex-col fixed inset-y-0 left-0 z-30 bg-white text-slate-800 border-r border-slate-100 shadow-xs select-none animate-pulse"
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-7 h-7 rounded-lg",
              pickTheme("bg-emerald-950/15", "bg-violet-950/15", "bg-amber-950/15", "bg-[#4A0D1D]/15", "bg-[#141210]/15")
            )}
          />
          <div
            className={cn(
              "h-5 w-24 rounded-md",
              pickTheme("bg-emerald-950/15", "bg-violet-950/15", "bg-amber-950/15", "bg-[#4A0D1D]/15", "bg-[#141210]/15")
            )}
          />
        </div>
      </div>

      {/* Workspace Selector Pill */}
      <div className="px-3.5 py-3">
        <div className="w-full flex items-center justify-between p-2 rounded-[14px] bg-white border border-slate-200/80 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                "w-9 h-9 rounded-full shrink-0",
                pickTheme("bg-emerald-950/12", "bg-violet-950/12", "bg-amber-950/12", "bg-[#4A0D1D]/12", "bg-[#141210]/12")
              )}
            />
            <div className="space-y-1.5 min-w-0">
              <div
                className={cn(
                  "h-3 w-24 rounded",
                  pickTheme("bg-emerald-950/15", "bg-violet-950/15", "bg-amber-950/15", "bg-[#4A0D1D]/15", "bg-[#141210]/15")
                )}
              />
              <div className="h-2.5 w-28 rounded bg-slate-200/80" />
            </div>
          </div>
          <div className="w-4 h-4 rounded bg-slate-200/80 shrink-0 ml-1.5" />
        </div>
      </div>

      {/* Navigation & Account */}
      <div className="flex-1 px-3 flex flex-col justify-between overflow-y-auto py-3">
        {/* Top Main Navigation + Divider + Workspace Utilities */}
        <div>
          <div className="space-y-1">
            <div
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-[8px] border",
                pickTheme(
                  "bg-emerald-50/80 border-emerald-200/50",
                  "bg-violet-50/80 border-violet-200/50",
                  "bg-amber-50/80 border-amber-200/50",
                  "bg-[#FCEEF1] border-[#F7E5E9]",
                  "bg-[#F4F1EB] border-[#DFD8C8]"
                )
              )}
            >
              <div
                className={cn(
                  "w-4 h-4 rounded shrink-0",
                  pickTheme("bg-emerald-950/15", "bg-violet-950/15", "bg-amber-950/15", "bg-[#4A0D1D]/15", "bg-[#141210]/15")
                )}
              />
              <div
                className={cn(
                  "h-3 w-28 rounded",
                  pickTheme("bg-emerald-950/15", "bg-violet-950/15", "bg-amber-950/15", "bg-[#4A0D1D]/15", "bg-[#141210]/15")
                )}
              />
            </div>
            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-[8px]">
              <div className="w-4 h-4 rounded bg-slate-200/80 shrink-0" />
              <div className="h-3 w-24 rounded bg-slate-200/80" />
            </div>
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[8px]">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded bg-slate-200/80 shrink-0" />
                <div className="h-3 w-20 rounded bg-slate-200/80" />
              </div>
              <div className="h-4 w-16 rounded-full bg-slate-100" />
            </div>
          </div>

          <div className="mt-2.5 pt-2.5 border-t border-slate-100 -mx-3 px-3 space-y-1">
            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-[8px]">
              <div className="w-4 h-4 rounded bg-slate-200/80 shrink-0" />
              <div className="h-3 w-20 rounded bg-slate-200/80" />
            </div>
            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-[8px]">
              <div className="w-4 h-4 rounded bg-slate-200/80 shrink-0" />
              <div className="h-3 w-20 rounded bg-slate-200/80" />
            </div>
          </div>
        </div>

        {/* Account Group */}
        <div className="mt-auto pt-3 border-t border-slate-100 -mx-3 px-3">
          <div className="w-full flex items-center justify-between p-2 rounded-[14px] bg-white border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={cn(
                  "w-8.5 h-8.5 rounded-full shrink-0",
                  pickTheme("bg-emerald-950/12", "bg-violet-950/12", "bg-amber-950/12", "bg-[#4A0D1D]/12", "bg-[#141210]/12")
                )}
              />
              <div className="space-y-1 min-w-0">
                <div className="h-2.5 w-14 rounded bg-slate-200/80" />
                <div
                  className={cn(
                    "h-3 w-20 rounded",
                    pickTheme("bg-emerald-950/15", "bg-violet-950/15", "bg-amber-950/15", "bg-[#4A0D1D]/15", "bg-[#141210]/15")
                  )}
                />
              </div>
            </div>
            <div className="w-4 h-4 rounded bg-slate-200/80 shrink-0" />
          </div>
        </div>
      </div>

      {/* Bottom Install App Banner Placeholder */}
      <div className="p-3 pb-3">
        <div
          className={cn(
            "p-4 rounded-[14px] border space-y-3",
            pickTheme(
              "bg-emerald-950/10 border-emerald-950/10",
              "bg-violet-950/10 border-violet-950/10",
              "bg-amber-950/10 border-amber-950/10",
              "bg-[#4A0D1D]/10 border-[#4A0D1D]/10",
              "bg-[#141210]/10 border-[#141210]/10"
            )
          )}
        >
          <div className="flex items-start gap-2.5">
            <div
              className={cn(
                "w-8 h-8 rounded-[10px] shrink-0",
                pickTheme("bg-emerald-950/15", "bg-violet-950/15", "bg-amber-950/15", "bg-[#4A0D1D]/15", "bg-[#141210]/15")
              )}
            />
            <div className="flex-1 space-y-1.5">
              <div
                className={cn(
                  "h-3 w-28 rounded",
                  pickTheme("bg-emerald-950/15", "bg-violet-950/15", "bg-amber-950/15", "bg-[#4A0D1D]/15", "bg-[#141210]/15")
                )}
              />
              <div
                className={cn(
                  "h-2.5 w-full rounded",
                  pickTheme("bg-emerald-950/10", "bg-violet-950/10", "bg-amber-950/10", "bg-[#4A0D1D]/10", "bg-[#141210]/10")
                )}
              />
              <div
                className={cn(
                  "h-2.5 w-3/4 rounded",
                  pickTheme("bg-emerald-950/10", "bg-violet-950/10", "bg-amber-950/10", "bg-[#4A0D1D]/10", "bg-[#141210]/10")
                )}
              />
            </div>
          </div>
          <div className="h-9 w-full rounded-[10px] bg-white/85" />
        </div>
      </div>
    </aside>
  );
}
