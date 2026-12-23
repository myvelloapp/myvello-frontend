"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, ArrowLeft, LayoutDashboard, Shield, ToggleLeft, Users } from "lucide-react";
import { useAuth } from "@/modules/authentication/AuthContext";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/health", label: "System Health", icon: Activity },
  { href: "/admin/flags", label: "Feature Flags", icon: ToggleLeft },
];

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const isSuperAdmin = Boolean((user as { is_super_admin?: boolean } | null)?.is_super_admin);

  useEffect(() => {
    if (!isLoading && (!user || !isSuperAdmin)) {
      router.replace("/dashboard");
    }
  }, [isLoading, user, isSuperAdmin, router]);

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-[#FAF8F4] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-[#B45309] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || !isSuperAdmin) {
    return null;
  }

  return (
    <div className="min-h-dvh bg-[#FAF8F4] text-[#141210]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E7E5E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="w-8 h-8 rounded-lg border border-[#E7E5E0] hover:bg-stone-50 flex items-center justify-center text-stone-600 shrink-0"
              title="Back to MyVello"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#141210] text-amber-400 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <span className="font-black text-sm tracking-tight truncate">MyVello Super Admin</span>
            </div>
          </div>

          <span className="hidden sm:inline-flex text-xs font-semibold text-stone-500 truncate">
            {user.email}
          </span>
        </div>

        {/* Navigation Tab Strip */}
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-stone-100">
          {NAV_ITEMS.map((item) => {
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
                  "flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors",
                  active
                    ? "border-[#B45309] text-[#141210]"
                    : "border-transparent text-stone-500 hover:text-[#141210]"
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#141210]">{title}</h1>
          {subtitle && <p className="text-xs text-stone-500 font-medium mt-0.5">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
