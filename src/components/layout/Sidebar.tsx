"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Shield } from "lucide-react";
import {
  Smartphone,
  Download,
  ChevronDown,
  LogOut,
  Crown,
  X,
} from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";
import { BrandLogo, resolveBrandLogoTheme } from "@/components/common/BrandLogo";
import {
  NavDashboardIcon,
  NavGarageIcon,
  NavEmiIcon,
  NavSubscriptionsIcon,
  NavDocumentsIcon,
  NavGroupsIcon,
  NavRemindersIcon,
  NavSettingsIcon,
  NavHistoryIcon,
} from "@/components/icons/NavIcons";
import { useNotifications } from "@/context/NotificationContext";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
import { useWorkspace } from "@/context/WorkspaceContext";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { WorkspaceSwitcherMenu } from "@/components/layout/WorkspaceSwitcherMenu";
import { DashboardWorkspaceMenu } from "@/components/dashboard/DashboardWorkspaceSwitcher";
import { SidebarSkeleton } from "@/components/layout/SidebarSkeleton";

interface SidebarNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  badge?: string;
  badgeCount?: number;
}

// Track whether sidebar has already run its initial entrance animation in this SPA session
let hasPlayedSidebarIntro = false;

export function Sidebar() {
  const pathname = usePathname();
  const { user: authUser } = useAuth();
  const flags = useFeatureFlags();
  const { unreadCount } = useNotifications();
  const {
    activeFeature,
    activeWorkspace,
    workspaces,
    switchWorkspace,
    isWorkspaceReady,
    moduleTheme,
    isSubscriptionTheme,
    isDocumentTheme,
    isVehicleTheme,
    isDashboardTheme,
  } = useWorkspace();
  const activeUiTheme = isDashboardTheme
    ? "obsidian"
    : isSubscriptionTheme
    ? "violet"
    : isDocumentTheme
    ? "amber"
    : isVehicleTheme
    ? "maroon"
    : "emerald";
  const [isFamilyDropdownOpen, setIsFamilyDropdownOpen] = useState(false);

  const inactiveNavClass = isDashboardTheme
    ? "text-[#5C4B37] hover:bg-[#FAF5E9] hover:text-[#141210] font-semibold"
    : isSubscriptionTheme
    ? "text-[#4C3A73] hover:bg-[#F5F1FE] hover:text-[#1E1042] font-semibold"
    : isDocumentTheme
    ? "text-[#73471E] hover:bg-[#FFF7EA] hover:text-[#451A03] font-semibold"
    : isVehicleTheme
    ? "text-[#6B3442] hover:bg-[#FCEEF1] hover:text-[#4A0D1D] font-semibold"
    : "text-[#2E5541] hover:bg-[#EFFAF3] hover:text-[#02361B] font-semibold";

  const inactiveIconClass = isDashboardTheme
    ? "text-[#8C7A63] group-hover:text-[#5C4B37]"
    : isSubscriptionTheme
    ? "text-[#7B699E] group-hover:text-[#4C3A73]"
    : isDocumentTheme
    ? "text-[#9C6E42] group-hover:text-[#73471E]"
    : isVehicleTheme
    ? "text-[#996573] group-hover:text-[#6B3442]"
    : "text-[#5A7D6B] group-hover:text-[#2E5541]";

  const themeDividerClass = isDashboardTheme
    ? "border-[#EFE6D5]"
    : isSubscriptionTheme
    ? "border-[#EAE2FA]"
    : isDocumentTheme
    ? "border-[#F6E6CE]"
    : isVehicleTheme
    ? "border-[#F5E1E6]"
    : "border-[#DCEFE5]";
  const [isPwaCardVisible, setIsPwaCardVisible] = useState(false);
  const isEmiRootRoute = pathname === "/emis";
  const logoTheme = resolveBrandLogoTheme(pathname, moduleTheme);
  const [shouldAnimateIntro] = useState(() => !hasPlayedSidebarIntro);
  const [isEmiPageReady, setIsEmiPageReady] = useState<boolean>(() => {
    if (hasPlayedSidebarIntro || !isEmiRootRoute) return true;
    if (typeof window !== "undefined") {
      return Boolean((window as Window & { __myvelloEmiReady?: boolean }).__myvelloEmiReady);
    }
    return false;
  });
  const familyDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEmiPageReady) return;
    const markReady = () => setIsEmiPageReady(true);
    window.addEventListener("myvello:emi_page_ready", markReady);
    const fallbackTimer = setTimeout(markReady, 2500);
    return () => {
      window.removeEventListener("myvello:emi_page_ready", markReady);
      clearTimeout(fallbackTimer);
    };
  }, [isEmiPageReady]);

  useEffect(() => {
    if (!isWorkspaceReady || !isEmiPageReady) return;
    hasPlayedSidebarIntro = true;
  }, [isWorkspaceReady, isEmiPageReady]);

  useEffect(() => {
    try {
      // If running inside installed mobile/standalone PWA, hide install card
      const isStandaloneApp =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: minimal-ui)").matches ||
        Boolean((window.navigator as { standalone?: boolean }).standalone);

      if (isStandaloneApp) {
        setIsPwaCardVisible(false);
        return;
      }

      // On website (browser), keep visible unless user dismissed in this session
      const isDismissed = sessionStorage.getItem("myvello_pwa_dismissed_session");
      if (isDismissed !== "true") {
        setIsPwaCardVisible(true);
      }
    } catch {
      setIsPwaCardVisible(false);
    }
  }, []);

  const handleDismissPwaCard = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPwaCardVisible(false);
    try {
      sessionStorage.setItem("myvello_pwa_dismissed_session", "true");
    } catch {
      // ignore
    }
  };

  const displayName = authUser?.name || "Junaid KT";
  const avatarUrl = authUser?.profile_photo || null;
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [authUser?.profile_photo]);

  const initialLetter = (displayName || "J").trim().charAt(0).toUpperCase();

  const isAccountPageActive =
    pathname.startsWith("/account") ||
    pathname.startsWith("/payment-history") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/install");

  const [isAccountOpen, setIsAccountOpen] = useState(isAccountPageActive);

  // Auto-expand when navigating to any account/profile route
  useEffect(() => {
    if (isAccountPageActive) {
      setIsAccountOpen(true);
    }
  }, [isAccountPageActive]);

  // Close family dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        familyDropdownRef.current &&
        !familyDropdownRef.current.contains(e.target as Node)
      ) {
        setIsFamilyDropdownOpen(false);
      }
    };
    if (isFamilyDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isFamilyDropdownOpen]);

  const mainNav: SidebarNavItem[] = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: pathname === "/dashboard" ? NavDashboardIcon.Active : NavDashboardIcon.Outline,
      active: pathname === "/dashboard",
    },
    {
      label: "Garage Management",
      href: "/vehicles",
      icon: pathname.startsWith("/vehicles") ? NavGarageIcon.Active : NavGarageIcon.Outline,
      active: pathname.startsWith("/vehicles"),
    },
    {
      label: "EMI Management",
      href: "/emis",
      icon: pathname.startsWith("/emis") ? NavEmiIcon.Active : NavEmiIcon.Outline,
      active: pathname.startsWith("/emis"),
    },
    {
      label: "Subscriptions",
      href: "/subscriptions",
      icon: pathname.startsWith("/subscriptions")
        ? NavSubscriptionsIcon.Active
        : NavSubscriptionsIcon.Outline,
      active: pathname.startsWith("/subscriptions"),
    },
    {
      label: "Document Vault",
      href: "/documents",
      icon: pathname.startsWith("/documents") ? NavDocumentsIcon.Active : NavDocumentsIcon.Outline,
      active: pathname.startsWith("/documents"),
    },
  ];

  const isRemindersActive = pathname === "/notifications";

  const utilityNav: SidebarNavItem[] = [
    {
      label: "My Groups",
      href: "/family",
      icon: pathname.startsWith("/family") ? NavGroupsIcon.Active : NavGroupsIcon.Outline,
      active: pathname.startsWith("/family"),
    },
    {
      label: "Reminders",
      href: "/notifications",
      icon: isRemindersActive ? NavRemindersIcon.Active : NavRemindersIcon.Outline,
      active: isRemindersActive,
      badgeCount: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  const searchParams = useSearchParams();
  const activeTabParam = searchParams?.get("tab");

  const isBillingActive = pathname.startsWith("/account/billing");
  const isAccountRoot = pathname === "/account";
  const isSettingsActive =
    pathname === "/settings" ||
    (isAccountRoot && (!activeTabParam || activeTabParam !== "history"));

  const isHistoryActive =
    pathname === "/payment-history" ||
    (isAccountRoot && activeTabParam === "history");

  const accountNav: SidebarNavItem[] = [
    {
      label: "Settings",
      href: "/account?tab=settings",
      icon: isSettingsActive ? NavSettingsIcon.Active : NavSettingsIcon.Outline,
      active: isSettingsActive,
    },
    {
      label: "Payment History",
      href: "/account?tab=history",
      icon: isHistoryActive ? NavHistoryIcon.Active : NavHistoryIcon.Outline,
      active: isHistoryActive,
    },
  ];

  if (!isWorkspaceReady || !isEmiPageReady) {
    return <SidebarSkeleton />;
  }

  return (
    <>
      <aside className="hidden lg:flex w-64 flex-col fixed inset-y-0 left-0 z-30 bg-white text-slate-800 border-r border-slate-100 shadow-xs select-none">
        {/* Brand Header */}
        <div
          className={cn(
            "h-16 flex items-center px-6 border-b border-slate-100",
            shouldAnimateIntro && "animate-emi-stat-in"
          )}
        >
          <BrandLogo
            className="h-9 w-auto"
            href="/dashboard"
            theme={logoTheme}
          />
        </div>

        {/* Workspace & Vault Selector (Visible on Dashboard + feature pages: EMI, Subscriptions, Documents, Garage) */}
        {(activeFeature !== null || isDashboardTheme) && (
          <div
            ref={familyDropdownRef}
            style={shouldAnimateIntro ? { animationDelay: "40ms" } : undefined}
            className={cn(
              "px-3.5 py-3 relative z-40",
              isFamilyDropdownOpen && "z-50",
              shouldAnimateIntro && "animate-emi-stat-in"
            )}
          >
          <button
            type="button"
            onClick={() => setIsFamilyDropdownOpen(!isFamilyDropdownOpen)}
            className={cn(
              "w-full flex items-center justify-between p-2 rounded-[14px] border shadow-2xs transition-all cursor-pointer group text-left outline-none focus:outline-none focus-visible:outline-none select-none",
              isDashboardTheme
                ? "bg-[#F6EFE0] border-[#DDD0B6]"
                : isSubscriptionTheme
                ? "bg-[#EAE2FB] border-[#C4B5FD]"
                : isDocumentTheme
                ? "bg-[#FFF3DC] border-[#F6D794]"
                : isVehicleTheme
                ? "bg-[#FAE6EB] border-[#EDB7C4]"
                : "bg-[#E2F5EB] border-[#9ADBB8]",
              isFamilyDropdownOpen &&
                (isDashboardTheme
                  ? "ring-2 ring-amber-500/15"
                  : isSubscriptionTheme
                  ? "ring-2 ring-violet-500/15"
                  : isDocumentTheme
                  ? "ring-2 ring-amber-500/15"
                  : isVehicleTheme
                  ? "ring-2 ring-[#881337]/15"
                  : "ring-2 ring-emerald-500/15")
            )}
            title="Switch Workspace"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <MemberAvatarStack
                members={activeWorkspace.members_preview}
                count={activeWorkspace.members_count}
                type={activeWorkspace.type}
                size="md"
                theme={activeUiTheme}
              />
              <div className="min-w-0 text-left">
                <span
                  className={cn(
                    "font-extrabold text-xs block truncate leading-tight",
                    isDashboardTheme ? "text-[#141210]" : "text-slate-900"
                  )}
                >
                  {activeWorkspace.name}
                </span>
                <span className="text-[10px] font-semibold text-slate-400 block leading-tight mt-0.5 truncate">
                  {activeWorkspace.subtitle}
                </span>
              </div>
            </div>
            <ChevronDown
              className={cn(
                "w-4 h-4 text-slate-400 transition-transform shrink-0 ml-1.5",
                isFamilyDropdownOpen &&
                  (isDashboardTheme
                    ? "rotate-180 text-[#B45309]"
                    : isSubscriptionTheme
                    ? "rotate-180 text-violet-700"
                    : isDocumentTheme
                    ? "rotate-180 text-orange-700"
                    : isVehicleTheme
                    ? "rotate-180 text-[#881337]"
                    : "rotate-180 text-emerald-700")
              )}
            />
          </button>

          {/* Workspace Switcher Popover */}
          {isFamilyDropdownOpen &&
            (isDashboardTheme ? (
              <DashboardWorkspaceMenu
                workspaces={workspaces}
                activeWorkspaceId={activeWorkspace.id}
                onSelect={(id) => switchWorkspace(id)}
                onClose={() => setIsFamilyDropdownOpen(false)}
                className="absolute top-[calc(100%-4px)] left-3.5 right-3.5"
              />
            ) : (
              <WorkspaceSwitcherMenu
                activeFeature={activeFeature}
                activeWorkspaceId={activeWorkspace.id}
                workspaces={workspaces}
                pathname={pathname}
                theme={activeUiTheme}
                onSelectWorkspace={(id) => switchWorkspace(id)}
                onClose={() => setIsFamilyDropdownOpen(false)}
                compact
                className="absolute top-[calc(100%-4px)] left-3.5 right-3.5"
              />
            ))}
          </div>
        )}

        {/* Main Navigation Viewport */}
        <div className="flex-1 px-3 flex flex-col justify-between overflow-y-auto py-3">
          {/* Top Main Navigation + Workspace Utilities */}
          <div>
            <nav className="space-y-1">
              {mainNav.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    style={shouldAnimateIntro ? { animationDelay: `${75 + idx * 40}ms` } : undefined}
                    onClick={(e) => {
                      if (item.href === "#") {
                        e.preventDefault();
                      }
                    }}
                    className={cn(
                      "flex items-center justify-between px-3.5 py-2.5 rounded-[8px] text-xs transition-all group outline-none focus:outline-none focus-visible:outline-none select-none",
                      shouldAnimateIntro && "animate-emi-stat-in",
                      item.active
                        ? isDashboardTheme
                          ? "bg-[#F4F1EB] text-[#141210] font-bold border border-[#DFD8C8] shadow-2xs"
                          : isSubscriptionTheme
                          ? "bg-violet-50/90 text-[#1E1042] font-bold border border-violet-200/75 shadow-2xs"
                          : isDocumentTheme
                          ? "bg-amber-50/95 text-[#451A03] font-bold border border-amber-200/85 shadow-2xs"
                          : isVehicleTheme
                          ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold border border-[#F7E5E9] shadow-2xs"
                          : "bg-emerald-50/80 text-[#02361B] font-bold border border-emerald-200/60 shadow-2xs"
                        : inactiveNavClass
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={cn(
                          "w-[18px] h-[18px] shrink-0 transition-colors",
                          item.active
                            ? isDashboardTheme
                              ? "text-[#B45309]"
                              : isSubscriptionTheme
                              ? "text-[#5B21B6]"
                              : isDocumentTheme
                              ? "text-[#C2410C]"
                              : isVehicleTheme
                              ? "text-[#881337]"
                              : "text-[#02361B]"
                            : inactiveIconClass
                        )}
                      />
                      <span>{item.label}</span>
                    </div>

                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Divider Line + My Groups & Reminders at Top */}
            <nav
              aria-label="Workspace utilities"
              className={cn("mt-2.5 pt-2.5 border-t -mx-3 px-3 space-y-1", themeDividerClass)}
            >
              {utilityNav.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    style={
                      shouldAnimateIntro
                        ? { animationDelay: `${75 + (mainNav.length + idx) * 40}ms` }
                        : undefined
                    }
                    className={cn(
                      "flex items-center justify-between px-3.5 py-2.5 rounded-[8px] text-xs transition-all group outline-none focus:outline-none focus-visible:outline-none select-none",
                      shouldAnimateIntro && "animate-emi-stat-in",
                      item.active
                        ? isDashboardTheme
                          ? "bg-[#F4F1EB] text-[#141210] font-bold border border-[#DFD8C8] shadow-2xs"
                          : isSubscriptionTheme
                          ? "bg-violet-50/90 text-[#1E1042] font-bold border border-violet-200/75 shadow-2xs"
                          : isDocumentTheme
                          ? "bg-amber-50/95 text-[#451A03] font-bold border border-amber-200/85 shadow-2xs"
                          : isVehicleTheme
                          ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold border border-[#F7E5E9] shadow-2xs"
                          : "bg-emerald-50/80 text-[#02361B] font-bold border border-emerald-200/60 shadow-2xs"
                        : inactiveNavClass
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={cn(
                          "w-[18px] h-[18px] shrink-0 transition-colors",
                          item.active
                            ? isDashboardTheme
                              ? "text-[#B45309]"
                              : isSubscriptionTheme
                              ? "text-[#5B21B6]"
                              : isDocumentTheme
                              ? "text-[#C2410C]"
                              : isVehicleTheme
                              ? "text-[#881337]"
                              : "text-[#02361B]"
                            : inactiveIconClass
                        )}
                      />
                      <span>{item.label}</span>
                    </div>

                    {item.badgeCount && (
                      <span className="w-5 h-5 rounded-full text-[10px] font-black bg-[#EF4444] text-white flex items-center justify-center shadow-xs">
                        {item.badgeCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Account Group with Collapsible Profile Section */}
          <div
            style={shouldAnimateIntro ? { animationDelay: "195ms" } : undefined}
            className={cn(
              "mt-auto pt-3 border-t -mx-3 px-3",
              themeDividerClass,
              shouldAnimateIntro && "animate-emi-stat-in"
            )}
          >
            {/* Interactive Collapsible Header */}
            <button
              type="button"
              onClick={() => setIsAccountOpen((prev) => !prev)}
              className={cn(
                "w-full flex items-center justify-between p-2 rounded-[14px] bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs transition-all cursor-pointer text-left group outline-none focus:outline-none focus-visible:outline-none select-none",
                (isAccountOpen || isAccountPageActive) &&
                  (isDashboardTheme
                    ? "border-[#B45309]/45 bg-[#FAF9F7]"
                    : isSubscriptionTheme
                    ? "border-violet-300 bg-slate-50/70"
                    : isDocumentTheme
                    ? "border-amber-300 bg-slate-50/70"
                    : isVehicleTheme
                    ? "border-[#E9B8C3] bg-slate-50/70"
                    : "border-emerald-300 bg-slate-50/70")
              )}
              aria-expanded={isAccountOpen}
              aria-label="Toggle profile and account menu"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={cn(
                    "relative w-8.5 h-8.5 rounded-full overflow-hidden shrink-0 border-[1.5px] flex items-center justify-center",
                    isDashboardTheme
                      ? "border-[#B45309]/45 bg-gradient-to-tr from-[#B45309] to-[#1C1917]"
                      : isSubscriptionTheme
                      ? "border-violet-400/55 bg-gradient-to-tr from-[#8B5CF6] to-[#4C1D95]"
                      : isDocumentTheme
                      ? "border-amber-400/60 bg-gradient-to-tr from-[#FB923C] to-[#C2410C]"
                      : isVehicleTheme
                      ? "border-[#881337]/45 bg-gradient-to-tr from-[#9F1239] to-[#4A0D1D]"
                      : "border-emerald-400/55 bg-gradient-to-tr from-[#1C9E30] to-[#005E35]"
                  )}
                >
                  {avatarUrl && !avatarError ? (
                    <Image
                      src={avatarUrl}
                      alt={displayName}
                      fill
                      unoptimized
                      sizes="34px"
                      className="object-cover"
                      onError={() => setAvatarError(true)}
                    />
                  ) : (
                    <span className="font-black text-xs text-white select-none leading-none tracking-tight">
                      {initialLetter}
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <span
                    className={cn(
                      "text-xs font-black transition-colors block truncate leading-tight",
                      isDashboardTheme
                        ? "text-[#141210] group-hover:text-[#B45309]"
                        : isSubscriptionTheme
                        ? "text-slate-800 group-hover:text-[#5B21B6]"
                        : isDocumentTheme
                        ? "text-slate-800 group-hover:text-[#C2410C]"
                        : isVehicleTheme
                        ? "text-slate-800 group-hover:text-[#881337]"
                        : "text-slate-800 group-hover:text-emerald-700"
                    )}
                  >
                    {displayName}
                  </span>
                  {flags.enforce_plan_limits ? (() => {
                    const rawPlanId = String(
                      (authUser as { current_plan_id?: string } | null)?.current_plan_id || "free"
                    ).toLowerCase();
                    const planId = rawPlanId === "family" ? "ultra" : rawPlanId;
                    const planLabel =
                      planId === "ultra"
                        ? "Ultra Account"
                        : planId === "pro"
                        ? "Pro Account"
                        : "Free Account";
                    return (
                      <span
                        className={cn(
                          "text-[10px] font-bold tracking-wide inline-flex items-center gap-1 leading-tight mt-0.5 truncate",
                          planId === "ultra"
                            ? "text-[#141210]"
                            : planId === "pro"
                            ? "text-[#B45309]"
                            : "text-slate-400"
                        )}
                      >
                        <Crown
                          className={cn(
                            "w-3 h-3 shrink-0",
                            planId === "ultra" && "text-amber-500"
                          )}
                        />
                        <span>{planLabel}</span>
                      </span>
                    );
                  })() : (
                    <span className="text-[10px] font-bold tracking-wide block leading-tight mt-0.5 text-slate-400">
                      Account
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center pl-2 shrink-0">
                <ChevronDown
                  className={cn(
                    "w-4 h-4 text-slate-400 group-hover:text-slate-700 transition-transform duration-200",
                    isAccountOpen &&
                      (isDashboardTheme
                        ? "rotate-180 text-[#B45309]"
                        : isSubscriptionTheme
                        ? "rotate-180 text-[#6D28D9]"
                        : isDocumentTheme
                        ? "rotate-180 text-[#C2410C]"
                        : isVehicleTheme
                        ? "rotate-180 text-[#881337]"
                        : "rotate-180 text-emerald-700")
                  )}
                />
              </div>
            </button>

            {/* Collapsible Sub-menu */}
            {isAccountOpen && (
              <nav className="mt-1.5 space-y-1 pl-1 animate-fade-in">
                {accountNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={cn(
                        "flex items-center justify-between px-3 py-2 rounded-[14px] text-xs transition-all group outline-none focus:outline-none focus-visible:outline-none select-none",
                        item.active
                          ? isDashboardTheme
                            ? "bg-[#F4F1EB] text-[#141210] font-bold border border-[#D8D1C4] shadow-2xs"
                            : isSubscriptionTheme
                            ? "bg-violet-50/90 text-[#1E1042] font-bold border border-violet-200/75 shadow-2xs"
                            : isDocumentTheme
                            ? "bg-amber-50/95 text-[#451A03] font-bold border border-amber-200/85 shadow-2xs"
                            : isVehicleTheme
                            ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold border border-[#F7E5E9] shadow-2xs"
                            : "bg-emerald-50/80 text-[#02361B] font-bold border border-emerald-200/60 shadow-2xs"
                          : inactiveNavClass
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon
                          className={cn(
                            "w-[17px] h-[17px] shrink-0 transition-colors",
                            item.active
                              ? isDashboardTheme
                                ? "text-[#B45309]"
                                : isSubscriptionTheme
                                ? "text-[#5B21B6]"
                                : isDocumentTheme
                                ? "text-[#C2410C]"
                                : isVehicleTheme
                                ? "text-[#881337]"
                                : "text-[#02361B]"
                              : inactiveIconClass
                          )}
                        />
                        <span>{item.label}</span>
                      </div>

                      {item.badge && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">
                          {item.badge}
                        </span>
                      )}

                      {item.badgeCount && (
                        <span className="w-5 h-5 rounded-full text-[10px] font-black bg-[#EF4444] text-white flex items-center justify-center shadow-xs">
                          {item.badgeCount}
                        </span>
                      )}
                    </Link>
                  );
                })}

                {/* Plan & Billing Link */}
                {flags.enforce_plan_limits && (() => {
                  const rawPlanId = String(
                    (authUser as { current_plan_id?: string } | null)?.current_plan_id || "free"
                  ).toLowerCase();
                  const planId = rawPlanId === "family" ? "ultra" : rawPlanId;
                  const planLabel = planId === "ultra" ? "Ultra" : planId === "pro" ? "Pro" : "Free";
                  return (
                    <Link
                      href="/account/billing"
                      className={cn(
                        "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[14px] text-xs transition-all group outline-none focus:outline-none focus-visible:outline-none select-none",
                        isBillingActive
                          ? isDashboardTheme
                            ? "bg-[#F4F1EB] text-[#141210] font-bold border border-[#D8D1C4] shadow-2xs"
                            : isSubscriptionTheme
                            ? "bg-violet-50/90 text-[#1E1042] font-bold border border-violet-200/75 shadow-2xs"
                            : isDocumentTheme
                            ? "bg-amber-50/95 text-[#451A03] font-bold border border-amber-200/85 shadow-2xs"
                            : isVehicleTheme
                            ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold border border-[#F7E5E9] shadow-2xs"
                            : "bg-emerald-50/80 text-[#02361B] font-bold border border-emerald-200/60 shadow-2xs"
                          : inactiveNavClass
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Crown
                          className={cn(
                            "w-4 h-4 shrink-0",
                            isBillingActive ? "text-[#B45309]" : "text-[#B45309]/85"
                          )}
                        />
                        <span className="truncate">Plan &amp; Billing</span>
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0",
                          planId === "ultra"
                            ? "bg-[#141210] text-amber-300 border-[#292524]"
                            : planId === "pro"
                            ? "bg-amber-50 text-[#92400E] border-amber-200/90"
                            : "bg-[#F3EFE8] text-stone-600 border-[#E7E5E0]"
                        )}
                      >
                        <span
                          className={cn(
                            "w-1.5 h-1.5 rounded-full shrink-0",
                            planId === "ultra"
                              ? "bg-amber-400"
                              : planId === "pro"
                              ? "bg-[#B45309]"
                              : "bg-stone-400"
                          )}
                        />
                        {planLabel}
                      </span>
                    </Link>
                  );
                })()}

                {/* Owner / Team Admin Panel Link */}
                {(() => {
                  const meta = authUser as {
                    is_super_admin?: boolean;
                    is_any_admin?: boolean;
                    admin_permissions?: string[] | null;
                  } | null;
                  const canOpenAdmin =
                    Boolean(meta?.is_super_admin) ||
                    Boolean(meta?.is_any_admin) ||
                    (Array.isArray(meta?.admin_permissions) && meta.admin_permissions.length > 0);
                  if (!canOpenAdmin) return null;
                  return (
                    <Link
                      href="/admin"
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[14px] text-xs font-extrabold text-[#92400E] bg-amber-50/80 hover:bg-amber-100/80 border border-amber-200/70 transition-all mt-1"
                    >
                      <Shield className="w-4 h-4 text-[#B45309] shrink-0" />
                      <span>{meta?.is_super_admin ? "Super Admin" : "Admin Panel"}</span>
                    </Link>
                  );
                })()}

                {/* Logout Action in Red */}
                <div className={cn("pt-1 mt-1 border-t", themeDividerClass)}>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== "undefined") {
                        window.dispatchEvent(
                          new CustomEvent("myvello:open_logout_modal")
                        );
                      }
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-[14px] text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50/80 transition-all group cursor-pointer text-left outline-none focus:outline-none focus-visible:outline-none select-none"
                  >
                    <div className="flex items-center gap-2.5">
                      <LogOut className="w-4 h-4 text-red-500 group-hover:text-red-600 transition-colors" />
                      <span>Log Out</span>
                    </div>
                  </button>
                </div>
              </nav>
            )}
          </div>
        </div>

        {/* Bottom PWA Install Card */}
        {isPwaCardVisible && (
          <div
            style={shouldAnimateIntro ? { animationDelay: "220ms" } : undefined}
            className={cn(
              "p-3 pb-3",
              shouldAnimateIntro ? "animate-emi-loan-in" : "animate-fade-in"
            )}
          >
            <div
              className={cn(
                "relative p-4 rounded-[14px] text-white space-y-3 border border-white/25 transition-transform duration-200 hover:-translate-y-0.5",
                isDashboardTheme
                  ? "card-gradient-obsidian shadow-[0_10px_26px_-6px_rgba(10,9,8,0.46)]"
                  : isSubscriptionTheme
                  ? "card-gradient-violet shadow-[0_10px_26px_-6px_rgba(76,29,149,0.38)]"
                  : isDocumentTheme
                  ? "card-gradient-amber shadow-[0_10px_26px_-6px_rgba(194,65,12,0.38)]"
                  : isVehicleTheme
                  ? "card-gradient-maroon shadow-[0_10px_26px_-6px_rgba(74,13,29,0.38)]"
                  : "card-gradient-vibrant shadow-[0_10px_26px_-6px_rgba(0,59,26,0.34)]"
              )}
            >
              {/* Subtle Ambient Sheen Overlay inside card edges */}
              {shouldAnimateIntro && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[14px] overflow-hidden"
                >
                  <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent animate-emi-center-sheen" />
                </div>
              )}

              {/* Close Button Matching Screenshot */}
              <button
                type="button"
                onClick={handleDismissPwaCard}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white text-slate-500 hover:text-slate-800 shadow-md border border-slate-200/90 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 z-10 outline-none focus:outline-none focus-visible:outline-none select-none"
                aria-label="Dismiss app install banner"
                title="Dismiss"
              >
                <X className="w-3 h-3 stroke-[2.4]" />
              </button>

              <Link href="/install" className="relative z-1 flex items-start gap-2.5 group/card cursor-pointer outline-none focus:outline-none focus-visible:outline-none select-none">
                <div
                  style={shouldAnimateIntro ? { animationDelay: "280ms" } : undefined}
                  className={cn(
                    "w-8 h-8 rounded-[10px] bg-white/20 backdrop-blur-md text-white flex items-center justify-center shrink-0 mt-0.5 group-hover/card:scale-105 transition-transform border border-white/30 shadow-2xs",
                    shouldAnimateIntro && "animate-emi-thumb-pop"
                  )}
                >
                  <Smartphone className="w-4 h-4 stroke-[2.2]" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-white leading-tight group-hover/card:underline drop-shadow-[0_1px_2px_rgba(0,35,20,0.5)]">
                    Install Myvello App
                  </h4>
                  <p className="text-[10px] text-white/95 font-medium leading-snug mt-0.5 drop-shadow-[0_1px_2px_rgba(0,35,20,0.4)]">
                    Add to your home screen for a faster experience.
                  </p>
                </div>
              </Link>

              <Link href="/install" className="block w-full outline-none focus:outline-none focus-visible:outline-none select-none">
                <button
                  type="button"
                  className={cn(
                    "w-full flex items-center justify-center gap-1.5 py-2.5 px-3 bg-white font-black text-xs rounded-[10px] shadow-sm hover:shadow transition-all cursor-pointer active:scale-[0.99] outline-none focus:outline-none focus-visible:outline-none select-none",
                    isDashboardTheme
                      ? "hover:bg-[#F4F1EB] text-[#141210]"
                      : isSubscriptionTheme
                      ? "hover:bg-violet-50 text-[#1E1042]"
                      : isDocumentTheme
                      ? "hover:bg-amber-50 text-[#451A03]"
                      : isVehicleTheme
                      ? "hover:bg-[#FCEEF1] text-[#4A0D1D]"
                      : "hover:bg-emerald-50 text-[#02361B]"
                  )}
                >
                  <Download
                    className={cn(
                      "w-3.5 h-3.5",
                      isDashboardTheme
                        ? "text-[#B45309]"
                        : isSubscriptionTheme
                        ? "text-[#6D28D9]"
                        : isDocumentTheme
                        ? "text-[#EA580C]"
                        : isVehicleTheme
                        ? "text-[#881337]"
                        : "text-[#009345]"
                    )}
                    strokeWidth={2.5}
                  />
                  <span>Install App</span>
                </button>
              </Link>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
