"use client";

import React, { useState, Suspense, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/modules/authentication/AuthContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { SidebarSkeleton } from "@/components/layout/SidebarSkeleton";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { LogoutConfirmationModal } from "@/components/common/LogoutConfirmationModal";
import { BrandLogo, resolveBrandLogoTheme } from "@/components/common/BrandLogo";
import { AppWaveBackground } from "@/components/layout/AppWaveBackground";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
import { MaintenanceScreen } from "@/components/common/MaintenanceScreen";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

const CurrencyOnboardingModal = dynamic(
  () => import("@/components/common/CurrencyOnboardingModal").then((mod) => mod.CurrencyOnboardingModal),
  { ssr: false }
);

interface DashboardLayoutProps {
  children: React.ReactNode;
  hideSidebar?: boolean;
  hideHeader?: boolean;
  hideMobileHeader?: boolean;
  hideNotifications?: boolean;
  isPopup?: boolean;
}

export function DashboardLayout({
  children,
  hideSidebar,
  hideHeader = false,
  hideMobileHeader,
  hideNotifications,
  isPopup,
}: DashboardLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isLoading, isAuthenticated, user } = useAuth();
  const flags = useFeatureFlags();
  const { moduleTheme, isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const adminUser = user as { is_super_admin?: boolean; admin_permissions?: string[] } | null;
  const isAdminUser = Boolean(
    adminUser?.is_super_admin ||
      (Array.isArray(adminUser?.admin_permissions) && adminUser.admin_permissions.length > 0)
  );
  const router = useRouter();
  const pathname = usePathname();

  const isFamilySubRoute = pathname.startsWith("/family/");
  const isSubscriptionSubRoute =
    pathname === "/subscriptions/new" || /^\/subscriptions\/\d+(?:\/edit)?$/.test(pathname);
  const isDocumentSubRoute =
    pathname === "/documents/new" || /^\/documents\/\d+(?:\/edit)?$/.test(pathname);
  const isVehicleSubRoute =
    pathname === "/vehicles/new" || /^\/vehicles\/\d+(?:\/edit)?$/.test(pathname);
  const logoTheme = resolveBrandLogoTheme(pathname, moduleTheme);
  const isHeroBannerRoute =
    pathname === "/dashboard" || pathname === "/emis" || pathname === "/subscriptions" || pathname === "/documents" || pathname === "/vehicles";
  const isPopupMode =
    isPopup ??
    (hideSidebar ?? (pathname === "/emis/new" || isSubscriptionSubRoute || isDocumentSubRoute || isVehicleSubRoute || isFamilySubRoute));
  const shouldHideNotifications =
    hideNotifications ??
    (isPopupMode || pathname === "/emis/new" || isSubscriptionSubRoute || isDocumentSubRoute || isVehicleSubRoute || isFamilySubRoute);
  const shouldHideMobileHeader =
    hideMobileHeader ??
    (pathname === "/family" ||
      pathname === "/notifications" ||
      pathname.startsWith("/account") ||
      pathname === "/payment-history" ||
      pathname === "/settings");

  useEffect(() => {
    const handleOpenMenu = () => setIsMobileMenuOpen(true);
    window.addEventListener("myvello:open_mobile_menu", handleOpenMenu);
    return () => window.removeEventListener("myvello:open_mobile_menu", handleOpenMenu);
  }, []);

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      } else if (user && !user.email_verified_at) {
        router.replace("/verify-email");
      }
    }
  }, [isLoading, isAuthenticated, user, router, pathname]);

  const waveTheme = isDashboardTheme
    ? "obsidian"
    : isSubscriptionTheme
    ? "violet"
    : isDocumentTheme
    ? "amber"
    : isVehicleTheme
    ? "maroon"
    : "emerald";

  // If session is verifying, unauthenticated, or email not verified, block rendering
  if (isLoading || !isAuthenticated || (user && !user.email_verified_at)) {
    return (
      <div
        suppressHydrationWarning
        className={cn(
          "min-h-screen min-h-dvh flex flex-col items-center justify-center p-6 text-center select-none pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] relative",
          isDashboardTheme
            ? "bg-[#FDFBF7] theme-dashboard"
            : isSubscriptionTheme
            ? "bg-[#F3EFFC] theme-subscription"
            : isDocumentTheme
            ? "bg-[#FFFCF5] theme-document"
            : isVehicleTheme
            ? "bg-[#FDF6F7] theme-vehicle"
            : "bg-[#EDF8F2]"
        )}
      >
        <AppWaveBackground
          theme={waveTheme}
        />
        <div className="relative z-10 flex flex-col items-center">
          <div className="mb-4 flex items-center justify-center">
            <BrandLogo className="h-10 w-auto" href="" theme={logoTheme} />
          </div>
          <div className="flex items-center gap-2.5 text-xs font-bold text-slate-500">
            <span
              className={cn(
                "w-3.5 h-3.5 border-2 border-t-transparent rounded-full animate-spin",
                isDashboardTheme
                  ? "border-[#B45309]"
                  : isSubscriptionTheme
                  ? "border-violet-600"
                  : isDocumentTheme
                  ? "border-orange-500"
                  : isVehicleTheme
                  ? "border-[#881337]"
                  : "border-emerald-600"
              )}
            />
            <span>Verifying secure session...</span>
          </div>
        </div>
      </div>
    );
  }

  // Maintenance mode blocks regular users while keeping Super Admin & Team Admins unblocked
  if (flags.maintenance_mode && !isAdminUser) {
    return <MaintenanceScreen />;
  }

  return (
    <div
      className={cn(
        "min-h-screen min-h-dvh flex flex-col font-sans text-slate-900 antialiased overflow-x-clip relative",
        isDashboardTheme
          ? "bg-[#FDFBF7] selection:bg-[#1C1917] selection:text-white theme-dashboard"
          : isSubscriptionTheme
          ? "bg-[#F3EFFC] selection:bg-violet-600 selection:text-white theme-subscription"
          : isDocumentTheme
          ? "bg-[#FFFCF5] selection:bg-orange-500 selection:text-white theme-document"
          : isVehicleTheme
          ? "bg-[#FDF6F7] selection:bg-[#881337] selection:text-white theme-vehicle"
          : "bg-[#EDF8F2] selection:bg-emerald-600 selection:text-white"
      )}
    >
      {/* Pure Code Vector Organic Wave Background */}
      <AppWaveBackground
        theme={waveTheme}
        hideMobileTopWave={isHeroBannerRoute}
      />

      {/* Desktop Fixed Sidebar (Omitted in popup modal flow) */}
      {!isPopupMode && (
        <Suspense fallback={<SidebarSkeleton />}>
          <Sidebar />
        </Suspense>
      )}

      {/* Main Content Area */}
      <div
        className={cn(
          "flex flex-col min-h-screen min-h-dvh relative transition-all duration-300",
          !isPopupMode && "lg:pl-64"
        )}
      >
        {/* Admin notice when Maintenance Mode is active */}
        {flags.maintenance_mode && isAdminUser && (
          <div className="relative z-30 flex items-center justify-center gap-2 bg-rose-600 px-4 py-1.5 text-center text-[11px] font-bold text-white">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Maintenance Mode is ON — regular users are paused.</span>
            <Link href="/admin/flags" className="underline underline-offset-2 hover:text-rose-100 ml-1">
              Manage
            </Link>
          </div>
        )}

        {/* Top Header */}
        {!hideHeader && (
          <Header
            onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
            isPopupMode={isPopupMode}
            hideNotifications={shouldHideNotifications}
            hideOnMobile={shouldHideMobileHeader}
          />
        )}

        {/* Page Viewport with safe-area padding for bottom mobile nav */}
        <main
          id="main-viewport"
          className={cn(
            "dashboard-main-viewport flex-1 flex flex-col min-w-0 overflow-x-clip outline-none focus:outline-none",
            isPopupMode
              ? "pb-6 sm:pb-8"
              : "pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-8"
          )}
        >
          {children}
        </main>
      </div>

      {/* Global Currency & Regional Onboarding Modal */}
      <CurrencyOnboardingModal />

      {/* Global Logout Confirmation Modal */}
      <LogoutConfirmationModal />

      {/* Mobile Navigation Drawer & Bottom Bar (Omitted in popup modal flow) */}
      {!isPopupMode && (
        <Suspense fallback={null}>
          <MobileNav
            isOpen={isMobileMenuOpen}
            onClose={() => setIsMobileMenuOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
