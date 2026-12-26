"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Car,
  CreditCard,
  Globe,
  LayoutDashboard,
  Menu,
  Receipt,
  ShieldPlus,
  ToggleLeft,
  Users,
  X,
} from "lucide-react";
import { Shield } from "@/components/icons/SolarIcons";
import { useAuth } from "@/modules/authentication/AuthContext";
import { BrandLogo } from "@/components/common/BrandLogo";
import { AdminNotificationsBell } from "@/components/admin/AdminNotificationsBell";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    title: "Platform",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, permission: "overview" },
      { href: "/admin/users", label: "Users", icon: Users, permission: "users" },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/admin/health", label: "System Health", icon: Activity, permission: "health" },
      { href: "/admin/vehicle-catalog", label: "Vehicle Catalog", icon: Car, permission: "health" },
      { href: "/admin/flags", label: "Feature Flags", icon: ToggleLeft, permission: "flags" },
      { href: "/admin/seo", label: "SEO & Scripts", icon: Globe, permission: "seo" },
      { href: "/admin/pricing", label: "Pricing & Plans", icon: CreditCard, permission: "pricing" },
      { href: "/admin/subscriptions", label: "Subscriptions", icon: Receipt, permission: "subscriptions" },
      { href: "/admin/team", label: "Team & Access", icon: ShieldPlus, permission: "owner" },
    ],
  },
];

export function AdminShell({
  title,
  subtitle,
  headerAction,
  children,
}: {
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const userMeta = user as {
    is_super_admin?: boolean;
    is_any_admin?: boolean;
    admin_permissions?: string[];
  } | null;

  const isSuperAdmin = Boolean(userMeta?.is_super_admin);
  const adminPermissions = Array.isArray(userMeta?.admin_permissions)
    ? userMeta.admin_permissions
    : [];
  const isAnyAdmin = isSuperAdmin || Boolean(userMeta?.is_any_admin) || adminPermissions.length > 0;

  const canSee = (perm: string) => isSuperAdmin || (perm !== "owner" && adminPermissions.includes(perm));

  useEffect(() => {
    if (!isLoading && (!user || !isAnyAdmin)) {
      router.replace("/dashboard");
    }
  }, [isLoading, user, isAnyAdmin, router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-[#FAF8F4] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-[#B45309] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || !isAnyAdmin) {
    return null;
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-5 pt-5 pb-4 border-b border-[#EFEAE0]">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo className="h-7.5 w-auto" href="/admin" />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden w-8 h-8 rounded-lg hover:bg-stone-100 flex items-center justify-center text-stone-500"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#141210] text-amber-400 text-[10px] font-black uppercase tracking-[0.14em]">
          <Shield className="w-3 h-3" />
          <span>{isSuperAdmin ? "Super Admin" : "Team Admin"}</span>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => canSee(item.permission));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title} className="space-y-1">
              <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.14em] text-stone-400 mb-1.5">
                {group.title}
              </p>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-bold transition-all",
                      active
                        ? "bg-amber-50 text-[#141210] border border-amber-200/80 shadow-2xs"
                        : "text-stone-600 hover:bg-stone-100/80 hover:text-[#141210] border border-transparent"
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0",
                        active ? "text-[#B45309]" : "text-stone-400"
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Bottom Owner Card + Back to App */}
      <div className="p-3 border-t border-[#EFEAE0] space-y-2">
        <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#141210] text-amber-400 font-black text-xs flex items-center justify-center shrink-0 overflow-hidden">
            {user.profile_photo ? (
              <img
                src={user.profile_photo}
                alt={user.name || "Admin"}
                className="w-full h-full object-cover"
              />
            ) : (
              (user.name || "A").charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#141210] truncate">
              {user.name || "Super Admin"}
            </p>
            <p className="text-[10.5px] text-stone-500 truncate">{user.email}</p>
          </div>
        </div>

        <Link
          href="/dashboard"
          className="w-full flex items-center justify-center gap-1.5 h-9 rounded-xl border border-[#E7E5E0] bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to MyVello</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#FAF8F4] text-[#141210] flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-[#E7E5E0] sticky top-0 h-dvh">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-white h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E7E5E0]">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden w-9 h-9 rounded-xl border border-[#E7E5E0] bg-white flex items-center justify-center text-[#141210] shrink-0"
                aria-label="Open admin menu"
              >
                <Menu className="w-4.5 h-4.5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-[#141210] leading-tight truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-[11px] sm:text-xs text-stone-500 font-medium truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {headerAction}
              <AdminNotificationsBell />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
          {children}
        </main>
      </div>
    </div>
  );
}
