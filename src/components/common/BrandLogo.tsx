"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type BrandLogoTheme = "default" | "emi" | "subscription" | "document" | "vehicle" | "dashboard";

interface BrandLogoProps {
  className?: string;
  href?: string;
  onClick?: () => void;
  priority?: boolean;
  iconOnly?: boolean;
  theme?: BrandLogoTheme;
}

export function resolveBrandLogoTheme(
  pathname?: string | null,
  activeModuleTheme?: "emi" | "subscription" | "document" | "vehicle" | "dashboard"
): BrandLogoTheme {
  if (!pathname) return "default";
  if (pathname.startsWith("/subscriptions")) return "subscription";
  if (pathname.startsWith("/documents")) return "document";
  if (pathname.startsWith("/vehicles")) return "vehicle";
  if (pathname.startsWith("/emis")) {
    return "emi";
  }
  if (
    pathname === "/dashboard" ||
    pathname.startsWith("/payment-history") ||
    pathname.startsWith("/family") ||
    pathname.startsWith("/notifications") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/billing") ||
    pathname.startsWith("/reminders")
  ) {
    return "dashboard";
  }
  return activeModuleTheme ?? "dashboard";
}

export function BrandLogo({
  className = "h-8 lg:h-9 w-auto",
  href = "/",
  onClick,
  priority = true,
  iconOnly = false,
  theme,
}: BrandLogoProps) {
  const pathname = usePathname();
  const resolvedTheme = theme ?? resolveBrandLogoTheme(pathname);

  const logoSrc = iconOnly
    ? "/icons/logo-ico.svg"
    : resolvedTheme === "dashboard"
    ? "/images/dashboard/logo.svg"
    : resolvedTheme === "subscription"
    ? "/images/subscription-categories/logo.svg"
    : resolvedTheme === "document"
    ? "/images/document-categories/logo.svg"
    : resolvedTheme === "vehicle"
    ? "/images/garage-categories/logo.svg"
    : resolvedTheme === "emi"
    ? "/images/emi-categories/logo.svg"
    : "/images/logo.svg";

  const logoImage = (
    <Image
      src={logoSrc}
      alt="myvello"
      width={iconOnly ? 108 : 324}
      height={iconOnly ? 108 : 76}
      priority={priority}
      unoptimized
      className={cn(
        iconOnly ? "h-12 w-12 object-contain block select-none" : "h-12 w-auto object-contain block select-none",
        className
      )}
    />
  );

  if (!href) return logoImage;

  return (
    <Link
      href={href}
      onClick={onClick}
      className="inline-flex items-center justify-center transition-transform hover:opacity-90 active:scale-95 shrink-0"
      aria-label="myvello"
    >
      {logoImage}
    </Link>
  );
}
