"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Crown, LogOut, Menu } from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BackButton } from "@/components/common/BackButton";
import { ProfileHeroCard } from "@/components/account/ProfileHeroCard";
import { AccountSkeleton } from "@/components/account/AccountSkeleton";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";
import SettingsPage from "@/app/(dashboard)/settings/page";
import PaymentHistoryPage from "@/app/(dashboard)/payment-history/page";

type AccountTab = "settings" | "history";

function AccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const flags = useFeatureFlags();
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

  const rawTabParam = searchParams.get("tab");
  const urlTab: AccountTab = rawTabParam === "history" ? "history" : "settings";
  const [optimisticTab, setOptimisticTab] = useState<{
    fromParam: string | null;
    tab: AccountTab;
  } | null>(null);

  const activeTab: AccountTab =
    optimisticTab && optimisticTab.fromParam === rawTabParam
      ? optimisticTab.tab
      : urlTab;

  const [visitedTabs, setVisitedTabs] = useState<Record<AccountTab, boolean>>(() => ({
    settings: urlTab === "settings",
    history: urlTab === "history",
  }));

  const isSettingsMounted = visitedTabs.settings || activeTab === "settings";
  const isHistoryMounted = visitedTabs.history || activeTab === "history";

  const prefetchTab = (tab: AccountTab) => {
    setVisitedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
  };

  const handleTabChange = (newTab: AccountTab) => {
    prefetchTab(newTab);
    setOptimisticTab({ fromParam: rawTabParam, tab: newTab });
    router.replace(`/account?tab=${newTab}`, { scroll: false });
  };

  return (
    <div className="relative pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none min-h-dvh">
      <div className="relative z-10 max-w-[1360px] mx-auto space-y-3.5 sm:space-y-4">
        {/* Single-Row Mobile Top Bar (Matches My Groups & Reminders 1:1) */}
        <div className="lg:hidden flex items-center justify-between gap-2.5 pb-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <BackButton fallback={pickTheme("/emis", "/subscriptions", "/documents", "/vehicles", "/dashboard")} />
            <h1
              className={cn(
                "text-[15px] sm:text-lg font-black tracking-tight truncate",
                pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
              )}
            >
              Account
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("myvello:open_mobile_menu"));
              }
            }}
            aria-label="Open navigation menu"
            title="Menu"
            className={cn(
              "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0",
              pickTheme(
                "shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)] text-[#02361B]",
                "shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)] text-[#1E1042]",
                "shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)] text-[#451A03]",
                "shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)] text-[#4A0D1D]",
                "shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)] text-[#141210]"
              )
            )}
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        {/* Desktop Heading */}
        <div className="hidden lg:flex items-center justify-between gap-4 lg:pb-0.5">
          <h1
            className={cn(
              "text-3xl font-black tracking-tight leading-tight",
              pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
            )}
          >
            Account
          </h1>
        </div>

        {/* Common Top Profile Card (Shared for Settings & Payment History) */}
        <ProfileHeroCard />

        {/* Unified Pure-White Tabbed Card (1:1 Continuity with Reminders, My Groups & EMI Details) */}
        <div
          className={cn(
            "animate-emi-calendar-in bg-white rounded-[22px] border",
            pickTheme(
              "border-emerald-100/90 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]",
              "border-violet-100/90 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]",
              "border-amber-100/90 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]",
              "border-[#F7E5E9] shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]",
              "border-[#E7E5E0] shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]"
            )
          )}
        >
          {/* Signature Pill Tabs Header inside the White Card (Settings First, History Second) */}
          <ScrollFadeRow
            className="border-b border-slate-100"
            scrollClassName="px-4 sm:px-6 pt-3 sm:pt-3.5 pb-2.5"
          >
            <div
              role="tablist"
              aria-label="Account sections"
              className="flex items-center gap-1.5 w-max min-w-full sm:w-auto animate-emi-stat-in"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "settings"}
                onPointerEnter={() => prefetchTab("settings")}
                onClick={() => handleTabChange("settings")}
                className={cn(
                  "px-4 py-1.5 rounded-full text-[12.5px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center justify-center border touch-manipulation active:scale-[0.98]",
                  activeTab === "settings"
                    ? pickTheme(
                      "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8] font-bold shadow-2xs",
                      "bg-[#EFE7FE] text-[#1E1042] border-[#DBC9FA] font-bold shadow-2xs",
                      "bg-[#FFF3EB] text-[#451A03] border-orange-200/90 font-bold shadow-2xs",
                      "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4] font-bold shadow-2xs",
                      "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4] font-bold shadow-2xs"
                    )
                    : cn(
                        "bg-transparent border-transparent text-slate-600 hover:bg-slate-50 font-semibold",
                        pickTheme("hover:text-[#02361B]", "hover:text-[#1E1042]", "hover:text-[#451A03]", "hover:text-[#4A0D1D]", "hover:text-[#141210]")
                      )
                )}
              >
                Settings
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "history"}
                onPointerEnter={() => prefetchTab("history")}
                onClick={() => handleTabChange("history")}
                className={cn(
                  "px-4 py-1.5 rounded-full text-[12.5px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center justify-center border touch-manipulation active:scale-[0.98]",
                  activeTab === "history"
                    ? pickTheme(
                      "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8] font-bold shadow-2xs",
                      "bg-[#EFE7FE] text-[#1E1042] border-[#DBC9FA] font-bold shadow-2xs",
                      "bg-[#FFF3EB] text-[#451A03] border-orange-200/90 font-bold shadow-2xs",
                      "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4] font-bold shadow-2xs",
                      "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4] font-bold shadow-2xs"
                    )
                    : cn(
                        "bg-transparent border-transparent text-slate-600 hover:bg-slate-50 font-semibold",
                        pickTheme("hover:text-[#02361B]", "hover:text-[#1E1042]", "hover:text-[#451A03]", "hover:text-[#4A0D1D]", "hover:text-[#141210]")
                      )
                )}
              >
                Payment History
              </button>

              {flags.enforce_plan_limits && (
              <Link
                href="/account/billing"
                className={cn(
                  "px-4 py-1.5 rounded-full text-[12.5px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 border touch-manipulation active:scale-[0.98] bg-transparent border-transparent text-slate-600 hover:bg-slate-50 font-semibold",
                  pickTheme("hover:text-[#02361B]", "hover:text-[#1E1042]", "hover:text-[#451A03]", "hover:text-[#4A0D1D]", "hover:text-[#141210]")
                )}
              >
                <Crown className="w-3.5 h-3.5 text-[#B45309]" />
                <span>Plan &amp; Billing</span>
              </Link>
              )}
            </div>
          </ScrollFadeRow>

          {/* Embedded Tab Views (Lazy-mounted on demand, instant 0ms switch once loaded) */}
          {isSettingsMounted && (
            <div className={activeTab === "settings" ? "block animate-fade-in" : "hidden"}>
              <SettingsPage embedded />
            </div>
          )}

          {isHistoryMounted && (
            <div className={activeTab === "history" ? "block animate-fade-in" : "hidden"}>
              <PaymentHistoryPage embedded />
            </div>
          )}
        </div>

        {/* Standalone Bottom Log Out Card */}
        {activeTab === "settings" && (
          <div
            className="animate-emi-loan-in"
            style={{ animationDelay: "60ms" }}
          >
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("myvello:open_logout_modal"));
                }
              }}
              className={cn(
                "w-full min-h-[50px] h-[52px] rounded-[20px] bg-white hover:bg-rose-50/50 text-rose-600 border text-[13.5px] sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] touch-manipulation transition-all",
                pickTheme(
                  "border-emerald-100/90 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]",
                  "border-violet-100/90 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]",
                  "border-amber-100/90 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]",
                  "border-[#F7E5E9] shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]",
                  "border-[#E7E5E0] shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]"
                )
              )}
            >
              <LogOut className="w-4 h-4 text-rose-500 stroke-[2.2]" />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={<AccountSkeleton />}>
        <AccountContent />
      </Suspense>
    </DashboardLayout>
  );
}
