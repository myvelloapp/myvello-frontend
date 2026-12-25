"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  X,
  LogOut,
  Smartphone,
  User,
  ChevronDown,
  Download,
  Crown,
  Shield,
} from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/context/NotificationContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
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

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MobileNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  badge?: string;
  badgeCount?: number;
}

export function MobileNav({ isOpen, onClose }: MobileNavProps) {
  const pathname = usePathname();
  const { moduleTheme, isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const logoTheme = resolveBrandLogoTheme(pathname, moduleTheme);
  const { unreadCount } = useNotifications();
  const { user } = useAuth();
  const flags = useFeatureFlags();
  const [isAccountOpen, setIsAccountOpen] = useState(true);
  const [isPwaCardVisible, setIsPwaCardVisible] = useState(false);
  const [isCompact, setIsCompact] = useState(false);

  // Instagram-style scroll listener: shrink navigation on scroll down, expand on scroll up
  useEffect(() => {
    let lastScrollY = typeof window !== "undefined" ? window.scrollY : 0;
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = Math.max(0, window.scrollY);

          // If near top of page, always keep normal full size
          if (currentScrollY <= 30) {
            setIsCompact(false);
          } else {
            const diff = currentScrollY - lastScrollY;
            // Scroll down past threshold -> shrink compact
            if (diff > 8 && currentScrollY > 50) {
              setIsCompact(true);
            }
            // Scroll up -> restore normal size
            else if (diff < -8) {
              setIsCompact(false);
            }
          }

          lastScrollY = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Reset to normal when route changes
  useEffect(() => {
    setIsCompact(false);
  }, [pathname]);

  useEffect(() => {
    try {
      const isStandaloneApp =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: minimal-ui)").matches ||
        Boolean((window.navigator as { standalone?: boolean }).standalone);

      if (isStandaloneApp) {
        setIsPwaCardVisible(false);
        return;
      }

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

  const mainNav: MobileNavItem[] = [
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

  const utilityNav: MobileNavItem[] = [
    {
      label: "My Groups",
      href: "/family",
      icon: pathname.startsWith("/family") ? NavGroupsIcon.Active : NavGroupsIcon.Outline,
      active: pathname.startsWith("/family"),
    },
    {
      label: "Reminders",
      href: "/notifications",
      icon: pathname === "/notifications" ? NavRemindersIcon.Active : NavRemindersIcon.Outline,
      active: pathname === "/notifications",
      badgeCount: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  const searchParams = useSearchParams();
  const activeTabParam = searchParams?.get("tab");

  const isBillingActive = pathname.startsWith("/account/billing");
  const isAccountRoot = pathname === "/account";
  const isSettingsTabActive =
    pathname === "/settings" ||
    (isAccountRoot && (!activeTabParam || activeTabParam !== "history"));

  const isHistoryTabActive =
    pathname === "/payment-history" ||
    (isAccountRoot && activeTabParam === "history");

  const accountNav: MobileNavItem[] = [
    {
      label: "Settings",
      href: "/account?tab=settings",
      icon: isSettingsTabActive ? NavSettingsIcon.Active : NavSettingsIcon.Outline,
      active: isSettingsTabActive,
    },
    {
      label: "Payment History",
      href: "/account?tab=history",
      icon: isHistoryTabActive ? NavHistoryIcon.Active : NavHistoryIcon.Outline,
      active: isHistoryTabActive,
    },
  ];

  const isEmiActive = pathname.startsWith("/emis");
  const isSubscriptionsActive = pathname.startsWith("/subscriptions");
  const isDocumentsActive = pathname.startsWith("/documents");
  const isNotificationActive = pathname === "/notifications";
  const isFamilyActive = pathname.startsWith("/family");
  const isAccountActive =
    pathname.startsWith("/account") ||
    pathname === "/settings" ||
    pathname === "/payment-history";

  const dockCircleSizeClass = isCompact
    ? "w-8.5 h-8.5"
    : "w-10.5 h-10.5 sm:w-11 sm:h-11";
  const dockIconSizeClass = isCompact
    ? "w-4.5 h-4.5"
    : "w-5 h-5 sm:w-5.5 sm:h-5.5";

  const dockItems: {
    label: string;
    href: string;
    active: boolean;
    icon: React.ComponentType<{ className?: string }>;
    showBadgeDot?: boolean;
  }[] = [
    {
      label: "Garage Management",
      href: "/vehicles",
      active: pathname.startsWith("/vehicles"),
      icon: pathname.startsWith("/vehicles") ? NavGarageIcon.Active : NavGarageIcon.Outline,
    },
    {
      label: "EMI Management",
      href: "/emis",
      active: isEmiActive,
      icon: isEmiActive ? NavEmiIcon.Active : NavEmiIcon.Outline,
    },
    {
      label: "Subscriptions",
      href: "/subscriptions",
      active: isSubscriptionsActive,
      icon: isSubscriptionsActive ? NavSubscriptionsIcon.Active : NavSubscriptionsIcon.Outline,
    },
    {
      label: "Document Vault",
      href: "/documents",
      active: isDocumentsActive,
      icon: isDocumentsActive ? NavDocumentsIcon.Active : NavDocumentsIcon.Outline,
    },
    {
      label: "Notifications",
      href: "/notifications",
      active: isNotificationActive,
      icon: isNotificationActive ? NavRemindersIcon.Active : NavRemindersIcon.Outline,
      showBadgeDot: unreadCount > 0,
    },
    {
      label: "Groups",
      href: "/family",
      active: isFamilyActive,
      icon: isFamilyActive ? NavGroupsIcon.Active : NavGroupsIcon.Outline,
    },
  ];

  return (
    <>
      {/* Slide-out Mobile Drawer (Clean Light Theme matching Desktop Sidebar) */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs animate-popup-backdrop"
            onClick={onClose}
          />

          {/* Drawer content */}
          <div className="fixed inset-y-0 left-0 w-72 sm:w-80 max-w-[85vw] bg-white text-slate-800 border-r border-slate-200/90 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.3)] flex flex-col justify-between z-10 animate-slide-right overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] select-none">
            <div className="flex-1 flex flex-col">
              {/* Header with Brand Logo & Close Button */}
              <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100 shrink-0">
                <BrandLogo
                  className="h-8 w-auto"
                  href="/dashboard"
                  theme={logoTheme}
                  onClick={onClose}
                />
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all active:scale-95 touch-manipulation cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Navigation Links + Divider + Workspace Utilities (Matching Desktop Sidebar) */}
              <div className="py-3">
                <div className="px-3 space-y-1">
                  {mainNav.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        style={{ animationDelay: `${60 + idx * 45}ms` }}
                        onClick={(e) => {
                          if (item.href === "#") {
                            e.preventDefault();
                          }
                          onClose();
                        }}
                        className={cn(
                          "flex items-center justify-between px-3.5 py-2.5 rounded-[12px] text-xs transition-all active:scale-[0.98] touch-manipulation animate-emi-stat-in",
                          item.active
                            ? isDashboardTheme
                              ? "bg-[#F4F1EB] text-[#141210] font-bold border border-[#DFD8C8] shadow-2xs"
                              : isSubscriptionTheme
                              ? "bg-violet-50/90 text-[#1E1042] font-bold border border-violet-200/75 shadow-2xs"
                              : isDocumentTheme
                              ? "bg-amber-50/95 text-[#451A03] font-bold border border-amber-200/85 shadow-2xs"
                              : isVehicleTheme
                              ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold border border-[#F5D5DC] shadow-2xs"
                              : "bg-emerald-50/80 text-[#02361B] font-bold border border-emerald-200/60 shadow-2xs"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold"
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
                                : "text-slate-400"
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
                </div>

                {/* Divider Line + My Groups & Reminders at Top */}
                <div className="mt-2.5 pt-2.5 px-3 border-t border-slate-100 space-y-1">
                  {utilityNav.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        style={{ animationDelay: `${60 + (mainNav.length + idx) * 45}ms` }}
                        onClick={onClose}
                        className={cn(
                          "flex items-center justify-between px-3.5 py-2.5 rounded-[12px] text-xs transition-all active:scale-[0.98] touch-manipulation animate-emi-stat-in",
                          item.active
                            ? isDashboardTheme
                              ? "bg-[#F4F1EB] text-[#141210] font-bold border border-[#DFD8C8] shadow-2xs"
                              : isSubscriptionTheme
                              ? "bg-violet-50/90 text-[#1E1042] font-bold border border-violet-200/75 shadow-2xs"
                              : isDocumentTheme
                              ? "bg-amber-50/95 text-[#451A03] font-bold border border-amber-200/85 shadow-2xs"
                              : isVehicleTheme
                              ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold border border-[#F5D5DC] shadow-2xs"
                              : "bg-emerald-50/80 text-[#02361B] font-bold border border-emerald-200/60 shadow-2xs"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold"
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
                                : "text-slate-400"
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
                </div>
              </div>

              {/* Account Group with Collapsible Submenu (Matching Desktop Sidebar) */}
              <div
                style={{ animationDelay: "195ms" }}
                className="mt-auto px-3 pt-3 border-t border-slate-100 animate-emi-stat-in"
              >
                <button
                  type="button"
                  onClick={() => setIsAccountOpen(!isAccountOpen)}
                  className={cn(
                    "w-full flex items-center justify-between p-2 rounded-[14px] bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs transition-all cursor-pointer text-left active:scale-[0.98] touch-manipulation",
                    isAccountOpen &&
                      (isDashboardTheme
                        ? "border-[#DFD8C8] ring-2 ring-amber-500/15 bg-[#FAF8F4]"
                        : isSubscriptionTheme
                        ? "border-violet-300 ring-2 ring-violet-500/15 bg-slate-50/70"
                        : isDocumentTheme
                        ? "border-amber-300 ring-2 ring-amber-500/15 bg-slate-50/70"
                        : isVehicleTheme
                        ? "border-[#E9B8C3] ring-2 ring-[#881337]/15 bg-slate-50/70"
                        : "border-emerald-300 ring-2 ring-emerald-500/15 bg-slate-50/70")
                  )}
                  aria-expanded={isAccountOpen}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        "relative w-8.5 h-8.5 rounded-full overflow-hidden shrink-0 ring-2 border border-white shadow-2xs flex items-center justify-center",
                        isDashboardTheme
                          ? "ring-amber-500/25 bg-gradient-to-tr from-[#44403C] to-[#141210]"
                          : isSubscriptionTheme
                          ? "ring-violet-500/20 bg-gradient-to-tr from-[#8B5CF6] to-[#4C1D95]"
                          : isDocumentTheme
                          ? "ring-amber-500/25 bg-gradient-to-tr from-[#FB923C] to-[#C2410C]"
                          : isVehicleTheme
                          ? "ring-[#881337]/20 bg-gradient-to-tr from-[#9F1239] to-[#4A0D1D]"
                          : "ring-emerald-500/20 bg-gradient-to-tr from-[#1C9E30] to-[#005E35]"
                      )}
                    >
                      {user?.profile_photo ? (
                        <Image
                          src={user.profile_photo}
                          alt={user?.name || "Account"}
                          fill
                          unoptimized
                          sizes="34px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="font-black text-xs text-white leading-none">
                          {user?.name ? user.name.charAt(0).toUpperCase() : "J"}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <span
                        className={cn(
                          "text-xs font-black truncate block leading-tight",
                          isDashboardTheme ? "text-[#141210]" : "text-slate-800"
                        )}
                      >
                        {user?.name || "Account"}
                      </span>
                      {flags.enforce_plan_limits ? (() => {
                        const rawPlanId = String(
                          (user as { current_plan_id?: string } | null)?.current_plan_id || "free"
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

                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-slate-400 transition-transform duration-200",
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
                </button>

                {isAccountOpen && (
                  <nav className="mt-1.5 space-y-1 pl-1 animate-fade-in">
                    {accountNav.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={onClose}
                          className={cn(
                            "flex items-center justify-between px-3 py-2 rounded-[12px] text-xs transition-all active:scale-[0.98] touch-manipulation",
                            item.active
                              ? isDashboardTheme
                                ? "bg-[#F4F1EB] text-[#141210] font-bold border border-[#DFD8C8]"
                                : isSubscriptionTheme
                                ? "bg-violet-50/90 text-[#1E1042] font-bold border border-violet-200/75"
                                : isDocumentTheme
                                ? "bg-amber-50/95 text-[#451A03] font-bold border border-amber-200/85"
                                : isVehicleTheme
                                ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold border border-[#F5D5DC]"
                                : "bg-emerald-50/80 text-[#02361B] font-bold border border-emerald-200/60"
                              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold"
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
                                  : "text-slate-400"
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
                        (user as { current_plan_id?: string } | null)?.current_plan_id || "free"
                      ).toLowerCase();
                      const planId = rawPlanId === "family" ? "ultra" : rawPlanId;
                      const planLabel = planId === "ultra" ? "Ultra" : planId === "pro" ? "Pro" : "Free";
                      return (
                        <Link
                          href="/account/billing"
                          onClick={onClose}
                          className={cn(
                            "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] text-xs transition-all active:scale-[0.98] touch-manipulation",
                            isBillingActive
                              ? isDashboardTheme
                                ? "bg-[#F4F1EB] text-[#141210] font-bold border border-[#DFD8C8]"
                                : isSubscriptionTheme
                                ? "bg-violet-50/90 text-[#1E1042] font-bold border border-violet-200/75"
                                : isDocumentTheme
                                ? "bg-amber-50/95 text-[#451A03] font-bold border border-amber-200/85"
                                : isVehicleTheme
                                ? "bg-[#FCEEF1] text-[#4A0D1D] font-bold border border-[#F5D5DC]"
                                : "bg-emerald-50/80 text-[#02361B] font-bold border border-emerald-200/60"
                              : "font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          )}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Crown className="w-4 h-4 text-[#B45309] shrink-0" />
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
                      const meta = user as {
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
                          onClick={onClose}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[12px] text-xs font-extrabold text-[#92400E] bg-amber-50/80 hover:bg-amber-100/80 border border-amber-200/70 transition-all mt-1 active:scale-[0.98] touch-manipulation"
                        >
                          <Shield className="w-4 h-4 text-[#B45309] shrink-0" />
                          <span>{meta?.is_super_admin ? "Super Admin" : "Admin Panel"}</span>
                        </Link>
                      );
                    })()}

                    {/* Logout in Red */}
                    <div className="pt-1 mt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (typeof window !== "undefined") {
                            window.dispatchEvent(new CustomEvent("myvello:open_logout_modal"));
                          }
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-[12px] text-xs font-semibold text-red-600 hover:bg-red-50/80 transition-all cursor-pointer text-left active:scale-[0.98] touch-manipulation"
                      >
                        <div className="flex items-center gap-2.5">
                          <LogOut className="w-4 h-4 text-red-500" />
                          <span>Log Out</span>
                        </div>
                      </button>
                    </div>
                  </nav>
                )}
              </div>
            </div>

            {/* Bottom PWA Install Banner (Matching Desktop Sidebar) */}
            {isPwaCardVisible && (
              <div
                style={{ animationDelay: "240ms" }}
                className="p-3 animate-emi-loan-in"
              >
                <div
                  className={cn(
                    "relative p-3.5 rounded-[14px] text-white space-y-2.5 border border-white/25",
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
                  {/* Subtle Ambient Sheen Overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[14px] overflow-hidden"
                  >
                    <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent animate-emi-center-sheen" />
                  </div>

                  {/* Close Button Matching Desktop */}
                  <button
                    type="button"
                    onClick={handleDismissPwaCard}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white text-slate-500 hover:text-slate-800 shadow-md border border-slate-200/90 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 z-10"
                    aria-label="Dismiss app install banner"
                    title="Dismiss"
                  >
                    <X className="w-3 h-3 stroke-[2.4]" />
                  </button>

                  <Link
                    href="/install"
                    onClick={onClose}
                    className="relative z-1 flex items-start gap-2.5 group cursor-pointer"
                  >
                    <div
                      style={{ animationDelay: "300ms" }}
                      className="w-8 h-8 rounded-[10px] bg-white/20 backdrop-blur-md text-white flex items-center justify-center shrink-0 mt-0.5 border border-white/30 shadow-2xs animate-emi-thumb-pop"
                    >
                      <Smartphone className="w-4 h-4 stroke-[2.2]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-white leading-tight drop-shadow-[0_1px_2px_rgba(0,35,20,0.5)]">
                        Install Myvello App
                      </h4>
                      <p className="text-[10px] text-white/95 font-medium leading-snug mt-0.5 drop-shadow-[0_1px_2px_rgba(0,35,20,0.4)]">
                        Faster standalone experience on your device.
                      </p>
                    </div>
                  </Link>

                  <Link href="/install" onClick={onClose} className="block w-full">
                    <button
                      type="button"
                      className={cn(
                        "w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-white font-black text-xs rounded-[8px] shadow-sm transition-all cursor-pointer active:scale-95",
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
          </div>
        </div>
      )}

      {/* Instagram-Style Floating Pill Navigation Bar (Mobile & Tablet) */}
      <nav
        className={cn(
          "lg:hidden fixed inset-x-3 sm:inset-x-4 mx-auto z-40 bg-white/95 backdrop-blur-2xl border border-white/80 rounded-full flex items-center justify-between select-none transition-all duration-300 ease-out will-change-[transform,max-width,padding,bottom]",
          isCompact
            ? "bottom-[max(8px,calc(8px+env(safe-area-inset-bottom)))] max-w-[324px] px-1.5 py-1 shadow-[0_8px_24px_-4px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.06)]"
            : "bottom-[max(10px,calc(10px+env(safe-area-inset-bottom)))] max-w-[392px] sm:max-w-[404px] px-1.5 sm:px-2 py-1.5 shadow-[0_12px_36px_-6px_rgba(15,23,42,0.16),0_4px_16px_-2px_rgba(15,23,42,0.08)]"
        )}
        aria-label="Mobile Navigation"
      >
        {dockItems.map(({ label, href, active, icon: Icon, showBadgeDot }) => (
          <Link
            key={href}
            href={href}
            className="relative flex items-center justify-center flex-1 min-w-0 min-h-[38px] sm:min-h-[44px] touch-manipulation active:scale-90 transition-transform"
            aria-label={label}
          >
            <div
              className={cn(
                "transition-all duration-300 flex items-center justify-center rounded-full aspect-square",
                dockCircleSizeClass,
                active
                  ? href === "/subscriptions" ||
                    (href !== "/emis" && href !== "/documents" && href !== "/vehicles" && isSubscriptionTheme)
                    ? "bg-[#EFEAFE] text-[#5B21B6] shadow-2xs border border-violet-200/80 font-bold"
                    : href === "/documents" ||
                      (href !== "/emis" && href !== "/subscriptions" && href !== "/vehicles" && isDocumentTheme)
                    ? "bg-[#FFF4DB] text-[#9A3412] shadow-2xs border border-amber-200/85 font-bold"
                    : href === "/vehicles" ||
                      (href !== "/emis" && href !== "/subscriptions" && href !== "/documents" && isVehicleTheme)
                    ? "bg-[#FCEEF1] text-[#881337] shadow-2xs border border-[#F5D5DC] font-bold"
                    : "bg-emerald-50 text-emerald-800 shadow-2xs border border-emerald-200/60 font-bold"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <div className="relative flex items-center justify-center">
                <Icon
                  className={cn(
                    "stroke-[2.2] transition-all duration-300",
                    dockIconSizeClass
                  )}
                />
                {showBadgeDot && (
                  <span
                    className={cn(
                      "absolute -top-0.5 -right-0.5 rounded-full bg-rose-500 ring-2 ring-white shadow-2xs transition-all duration-300",
                      isCompact ? "w-2 h-2" : "w-2.5 h-2.5"
                    )}
                  />
                )}
              </div>
            </div>
          </Link>
        ))}

        {/* 6th Icon: Account (Instagram-Style Avatar Circle) */}
        <Link
          href="/account"
          className="flex items-center justify-center flex-1 min-w-0 min-h-[38px] sm:min-h-[44px] touch-manipulation active:scale-90 transition-transform"
          aria-label="Account"
        >
          <div
            className={cn(
              "transition-all duration-300 flex items-center justify-center rounded-full aspect-square",
              dockCircleSizeClass,
              isAccountActive &&
                (isDashboardTheme
                  ? "bg-[#F4F1EB] shadow-2xs border border-[#DFD8C8]"
                  : isSubscriptionTheme
                  ? "bg-[#EFEAFE] shadow-2xs border border-violet-200/80"
                  : isDocumentTheme
                  ? "bg-[#FFF4DB] shadow-2xs border border-amber-200/85"
                  : isVehicleTheme
                  ? "bg-[#FCEEF1] shadow-2xs border border-[#F5D5DC]"
                  : "bg-emerald-50 shadow-2xs border border-emerald-200/60")
            )}
          >
            <div
              className={cn(
                "rounded-full aspect-square overflow-hidden flex items-center justify-center font-bold text-xs transition-all duration-300 shadow-2xs",
                isCompact ? "w-6 h-6" : "w-7 h-7 sm:w-7.5 sm:h-7.5",
                isAccountActive
                  ? isDashboardTheme
                    ? "ring-2 ring-[#B45309] ring-offset-2 ring-offset-white scale-105"
                    : isSubscriptionTheme
                    ? "ring-2 ring-[#6D28D9] ring-offset-2 ring-offset-white scale-105"
                    : isDocumentTheme
                    ? "ring-2 ring-[#EA580C] ring-offset-2 ring-offset-white scale-105"
                    : isVehicleTheme
                    ? "ring-2 ring-[#881337] ring-offset-2 ring-offset-white scale-105"
                    : "ring-2 ring-emerald-600 ring-offset-2 ring-offset-white scale-105"
                  : "opacity-85 hover:opacity-100"
              )}
            >
              {user?.profile_photo ? (
                <Image
                  src={user.profile_photo}
                  alt={user?.name || "Account"}
                  width={isCompact ? 24 : 30}
                  height={isCompact ? 24 : 30}
                  unoptimized
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className={cn(
                    "w-full h-full flex items-center justify-center",
                    isAccountActive
                      ? isDashboardTheme
                        ? "bg-[#1C1917] text-amber-300"
                        : isSubscriptionTheme
                        ? "bg-[#6D28D9] text-white"
                        : isDocumentTheme
                        ? "bg-[#EA580C] text-white"
                        : isVehicleTheme
                        ? "bg-[#881337] text-white"
                        : "bg-[#1C9E30] text-white"
                      : "bg-slate-200 text-slate-700"
                  )}
                >
                  {user?.name ? (
                    user.name.charAt(0).toUpperCase()
                  ) : (
                    <User className={isCompact ? "w-3.5 h-3.5" : "w-4 h-4"} />
                  )}
                </div>
              )}
            </div>
          </div>
        </Link>
      </nav>
    </>
  );
}
