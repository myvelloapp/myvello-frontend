"use client";

import React, { useId, useState } from "react";
import { Repeat } from "@/components/icons/SolarIcons";
import { cn } from "@/lib/utils";
import {
  getSubscriptionVisualTheme,
  SubscriptionBrandKey,
} from "@/lib/subscriptionBrands";

interface SubscriptionLogoProps {
  name?: string | null;
  merchant?: string | null;
  logoUrl?: string | null;
  websiteUrl?: string | null;
  categoryName?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "hero";
  className?: string;
}

const SIZE_MAP: Record<NonNullable<SubscriptionLogoProps["size"]>, string> = {
  xs: "w-5 h-5 rounded-[6px] text-[9px]",
  sm: "w-9 h-9 rounded-[11px] text-xs",
  md: "w-11 h-11 rounded-[13px] text-sm",
  lg: "w-13 h-13 rounded-[15px] text-base",
  hero: "w-16 h-16 rounded-[18px] text-xl",
};

const WHITE_BG_BRAND_KEYS = new Set<SubscriptionBrandKey>([
  "google_one",
  "spotify",
  "youtube",
  "icloud",
  "microsoft_365",
  "notion",
  "dropbox",
  "slack",
  "jio",
  "xbox",
]);

function renderOfficialBrandSvg(
  key: SubscriptionBrandKey,
  uid: string
): React.ReactNode {
  const icloudGradId = `icloud-grad-${uid}`;
  const appleMusicGradId = `applemusic-grad-${uid}`;
  const canvaGradId = `canva-grad-${uid}`;
  const hotstarGradId = `hotstar-grad-${uid}`;

  switch (key) {
    case "netflix":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#141414" />
          <path d="M19 13h9v38h-9z" fill="#B20710" />
          <path d="M36 13h9v38h-9z" fill="#B20710" />
          <path d="M19 13l17 38h9L28 13z" fill="#E50914" />
        </svg>
      );

    case "google_one":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FFFFFF" />
          <path
            d="M35.5 14a4.5 4.5 0 0 1 4.5 4.5V27h-9v-2.7l-5.7 4.4a4.5 4.5 0 0 1-5.5-7.1l10-7.7A4.5 4.5 0 0 1 35.5 14z"
            fill="#4285F4"
          />
          <path
            d="M31 24.3v10.2l-5.7-4.4a4.5 4.5 0 0 1 0-7.1l5.7-4.4v5.7z"
            fill="#EA4335"
          />
          <path d="M31 34.5h9v8.8l-9 0z" fill="#FBBC04" />
          <path
            d="M31 43.3h9v2.2a4.5 4.5 0 0 1-9 0v-2.2z"
            fill="#34A853"
          />
        </svg>
      );

    case "spotify":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FFFFFF" />
          <circle cx="32" cy="32" r="22" fill="#1DB954" />
          <path
            d="M21 25.5c7.5-2.2 16.5-1.7 23 1.8"
            stroke="#111827"
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M22.8 32.5c6-1.7 13.3-1.2 18.6 1.5"
            stroke="#111827"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M24.6 39c4.6-1.2 10.1-.8 14.3 1.2"
            stroke="#111827"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case "youtube":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FFFFFF" />
          <rect x="9" y="17" width="46" height="30" rx="9" fill="#FF0000" />
          <path d="M27.5 25l12.5 7-12.5 7V25z" fill="#FFFFFF" />
        </svg>
      );

    case "amazon_prime":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#00A8E1" />
          <text
            x="32"
            y="32"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="14.5"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            prime
          </text>
          <path
            d="M17 39.5c8.5 6.2 21.5 6.2 30 0"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M43 38l4.5 1-1.2 4.5"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );

    case "icloud":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FFFFFF" />
          <defs>
            <linearGradient id={icloudGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <path
            d="M21 44h23.5a8.5 8.5 0 0 0 1.4-16.9A12 12 0 0 0 23 23.8 9.5 9.5 0 0 0 21 44z"
            fill={`url(#${icloudGradId})`}
          />
        </svg>
      );

    case "apple_music":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={appleMusicGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FF5F6D" />
              <stop offset="100%" stopColor="#FA233B" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="#FA233B" />
          <rect width="64" height="64" fill={`url(#${appleMusicGradId})`} />
          <path
            d="M42 18v21.5a5 5 0 1 1-3.5-4.7V24.8l-13 3.2v15.5a5 5 0 1 1-3.5-4.7V22l20-4z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "apple_tv":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#18181B" />
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="18"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
          >
            tv+
          </text>
        </svg>
      );

    case "chatgpt":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#10A37F" />
          <g
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <circle cx="32" cy="32" r="14" strokeDasharray="16 6" />
            <polygon points="32,20 42,26 42,38 32,44 22,38 22,26" />
          </g>
        </svg>
      );

    case "claude":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#F5EDE6" />
          <g stroke="#D97757" strokeWidth="3.2" strokeLinecap="round">
            <line x1="32" y1="14" x2="32" y2="50" />
            <line x1="14" y1="32" x2="50" y2="32" />
            <line x1="19" y1="19" x2="45" y2="45" />
            <line x1="45" y1="19" x2="19" y2="45" />
          </g>
        </svg>
      );

    case "perplexity":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#1A353B" />
          <path
            d="M32 14v36M19 23l13 9 13-9M19 41l13-9 13 9M21 18h22v28H21z"
            stroke="#38BDF8"
            strokeWidth="2.6"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );

    case "microsoft_365":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FFFFFF" />
          <rect x="14" y="14" width="16" height="16" rx="2.5" fill="#F25022" />
          <rect x="34" y="14" width="16" height="16" rx="2.5" fill="#7FBA00" />
          <rect x="14" y="34" width="16" height="16" rx="2.5" fill="#00A4EF" />
          <rect x="34" y="34" width="16" height="16" rx="2.5" fill="#FFB900" />
        </svg>
      );

    case "notion":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FFFFFF" />
          <rect
            x="14"
            y="14"
            width="36"
            height="36"
            rx="6"
            fill="#FFFFFF"
            stroke="#191919"
            strokeWidth="3.2"
          />
          <path
            d="M24 41V23h4.5l9 12V23H41v18h-4.2l-9.3-12.4V41H24z"
            fill="#191919"
          />
        </svg>
      );

    case "canva":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={canvaGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00C4CC" />
              <stop offset="55%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#7D2AE8" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="#3B82F6" />
          <rect width="64" height="64" fill={`url(#${canvaGradId})`} />
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="16"
            fontWeight="900"
            fontStyle="italic"
            fontFamily="system-ui, sans-serif"
          >
            Canva
          </text>
        </svg>
      );

    case "adobe":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FA0F00" />
          <path
            d="M36.5 16H49v32L36.5 16zM27.5 16H15v32L27.5 16zM32 28l8 20h-5.5l-2.3-6h-5.5L32 28z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "figma":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#1E1E1E" />
          <rect x="21" y="12" width="11" height="13" rx="6" fill="#F24E1E" />
          <rect x="32" y="12" width="11" height="13" rx="6" fill="#FF7262" />
          <rect x="21" y="25" width="11" height="13" rx="6" fill="#A259FF" />
          <circle cx="37.5" cy="31.5" r="5.5" fill="#1ABCFE" />
          <path d="M21 38h11v6.5a5.5 5.5 0 1 1-11 0V38z" fill="#0ACF83" />
        </svg>
      );

    case "github":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#181717" />
          <path
            d="M32 15a17 17 0 0 0-5.4 33.1c.85.15 1.15-.37 1.15-.82v-2.9c-4.7 1.02-5.7-2.26-5.7-2.26-.77-1.95-1.88-2.47-1.88-2.47-1.53-1.05.12-1.03.12-1.03 1.7.12 2.6 1.75 2.6 1.75 1.5 2.58 3.95 1.84 4.92 1.4.15-1.09.59-1.84 1.07-2.26-3.75-.43-7.7-1.88-7.7-8.34 0-1.84.66-3.35 1.74-4.53-.17-.43-.75-2.15.17-4.47 0 0 1.42-.45 4.65 1.73a16.2 16.2 0 0 1 8.46 0c3.23-2.18 4.65-1.73 4.65-1.73.92 2.32.34 4.04.17 4.47 1.08 1.18 1.74 2.69 1.74 4.53 0 6.48-3.95 7.91-7.72 8.33.61.52 1.15 1.56 1.15 3.14v4.66c0 .45.3.98 1.16.82A17 17 0 0 0 32 15z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "dropbox":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FFFFFF" />
          <path d="M22 15l10 6.5L22 28l-10-6.5zM42 15l10 6.5L42 28l-10-6.5zM12 34.5L22 28l10 6.5-10 6.5zM32 34.5L42 28l10 6.5-10 6.5zM22 43l10-6.5L42 43l-10 6.5z" fill="#0061FF" />
        </svg>
      );

    case "zoom":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#0B5CFF" />
          <rect x="13" y="21" width="25" height="22" rx="5" fill="#FFFFFF" />
          <path d="M40 27.5l11-6v21l-11-6v-9z" fill="#FFFFFF" />
        </svg>
      );

    case "slack":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FFFFFF" />
          <rect x="15" y="25" width="12" height="6" rx="3" fill="#E01E5A" />
          <rect x="25" y="15" width="6" height="12" rx="3" fill="#36C5F0" />
          <rect x="33" y="15" width="6" height="12" rx="3" fill="#2EB67D" />
          <rect x="37" y="25" width="12" height="6" rx="3" fill="#2EB67D" />
          <rect x="37" y="33" width="12" height="6" rx="3" fill="#ECB22E" />
          <rect x="33" y="37" width="6" height="12" rx="3" fill="#E01E5A" />
          <rect x="25" y="37" width="6" height="12" rx="3" fill="#36C5F0" />
          <rect x="15" y="33" width="12" height="6" rx="3" fill="#ECB22E" />
        </svg>
      );

    case "discord":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#5865F2" />
          <path
            d="M44 21.5a24 24 0 0 0-6-2l-.8 1.6a22 22 0 0 0-10.4 0L26 19.5a24 24 0 0 0-6 2C16.2 27.2 15.1 32.8 15.6 38.3a24 24 0 0 0 7.4 3.7l1.5-2.5a15 15 0 0 1-2.4-1.2l.6-.4a17 17 0 0 0 18.6 0l.6.4a15 15 0 0 1-2.4 1.2l1.5 2.5a24 24 0 0 0 7.4-3.7c.6-6.2-.9-11.7-4.4-16.8zM26.5 34.5c-1.4 0-2.5-1.3-2.5-2.8s1.1-2.8 2.5-2.8 2.5 1.3 2.5 2.8-1.1 2.8-2.5 2.8zm11 0c-1.4 0-2.5-1.3-2.5-2.8s1.1-2.8 2.5-2.8 2.5 1.3 2.5 2.8-1.1 2.8-2.5 2.8z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "jiohotstar":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={hotstarGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0A1B48" />
              <stop offset="55%" stopColor="#1247B5" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="#1247B5" />
          <rect width="64" height="64" fill={`url(#${hotstarGradId})`} />
          <path
            d="M32 14l4.8 11.4 12.2 1-9.3 8 2.9 12L32 40l-10.6 6.4 2.9-12-9.3-8 12.2-1z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "jio":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FFFFFF" />
          <circle cx="32" cy="32" r="22" fill="#0F3CC9" />
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="19"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            Jio
          </text>
        </svg>
      );

    case "airtel":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#E40000" />
          <path
            d="M41 21c-7.5-3.5-19 2-20 11-.8 7.2 5.4 13 12 11.5 5-1.1 8.5-5.6 8.5-10.6 0-3-1.8-5.5-5-5.5-3.8 0-7.5 3.6-7.5 7.5"
            stroke="#FFFFFF"
            strokeWidth="4.2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case "sonyliv":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#0F172A" />
          <rect x="13" y="17" width="38" height="30" rx="8" fill="#F59E0B" />
          <text
            x="32"
            y="37"
            textAnchor="middle"
            fill="#111827"
            fontSize="14"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            LIV
          </text>
        </svg>
      );

    case "zee5":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#2B0945" />
          <circle cx="32" cy="32" r="19" fill="none" stroke="#C084FC" strokeWidth="3.5" />
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="16"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            Z5
          </text>
        </svg>
      );

    case "playstation":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#003791" />
          <text
            x="32"
            y="39"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="20"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            PS
          </text>
        </svg>
      );

    case "xbox":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#FFFFFF" />
          <circle cx="32" cy="32" r="22" fill="#107C10" />
          <path
            d="M21 21c7 5.5 15 13 22 22M43 21c-7 5.5-15 13-22 22"
            stroke="#FFFFFF"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case "linkedin":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#0A66C2" />
          <text
            x="32"
            y="42"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="28"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            in
          </text>
        </svg>
      );

    case "duolingo":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#58CC02" />
          <circle cx="24" cy="30" r="6" fill="#FFFFFF" />
          <circle cx="40" cy="30" r="6" fill="#FFFFFF" />
          <circle cx="24" cy="30" r="2.7" fill="#111827" />
          <circle cx="40" cy="30" r="2.7" fill="#111827" />
          <path d="M28 38l4 5 4-5h-8z" fill="#FF9600" />
        </svg>
      );

    case "audible":
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" fill="#F8991D" />
          <path d="M16 33l16 11 16-11" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M22 27c6-4 14-4 20 0M26 21c4-2.5 8-2.5 12 0" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );

    default:
      return null;
  }
}

export function SubscriptionLogo({
  name,
  merchant,
  logoUrl,
  websiteUrl,
  categoryName,
  size = "md",
  className,
}: SubscriptionLogoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const [failedFaviconDomain, setFailedFaviconDomain] = useState<string | null>(null);
  const [failedEnrichDomain, setFailedEnrichDomain] = useState<string | null>(null);

  const theme = getSubscriptionVisualTheme({
    name,
    merchant,
    websiteUrl,
    categoryName,
  });

  const displayName = merchant || name || "Subscription";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");

  const sizeClass = SIZE_MAP[size];

  // 0. Official MyVello brand tile (copper-obsidian coin icon + warm copper-ivory gradient & border)
  const isMyVelloBrand =
    theme.brandKey === "myvello" ||
    `${name || ""} ${merchant || ""}`.toLowerCase().includes("myvello") ||
    Boolean(websiteUrl && websiteUrl.toLowerCase().includes("myvello.app")) ||
    Boolean(logoUrl && logoUrl.toLowerCase().includes("/images/favicon.svg"));
  if (isMyVelloBrand) {
    return (
      <div
        style={{
          background: "linear-gradient(155deg, #FFFFFF 8%, #FDF3E7 58%, #F6DFC6 100%)",
        }}
        className={cn(
          "relative shrink-0 overflow-hidden border border-[#F2DAC1] shadow-[0_1px_4px_-1px_rgba(180,83,9,0.10)] flex items-center justify-center select-none",
          sizeClass,
          className
        )}
      >
        <img
          src="/images/myvello-icon.png"
          alt={displayName}
          className="w-full h-full object-contain p-[10%] select-none"
          loading="lazy"
        />
      </div>
    );
  }

  // 1. Explicit custom logo URL saved on the subscription
  if (logoUrl && failedLogoUrl !== logoUrl) {
    return (
      <div
        className={cn(
          "relative shrink-0 overflow-hidden bg-white border border-slate-200/75 shadow-xs flex items-center justify-center",
          sizeClass,
          className
        )}
      >
        <img
          src={logoUrl}
          alt={displayName}
          className="w-full h-full object-contain p-1 select-none"
          onError={() => setFailedLogoUrl(logoUrl)}
          loading="lazy"
        />
      </div>
    );
  }

  // 2. Crisp bundled full-color official brand emblem
  if (theme.brandKey) {
    const svg = renderOfficialBrandSvg(theme.brandKey, uid);
    if (svg) {
      const hasWhiteBg = WHITE_BG_BRAND_KEYS.has(theme.brandKey);
      return (
        <div
          className={cn(
            "relative shrink-0 overflow-hidden flex items-center justify-center select-none",
            hasWhiteBg && "border border-slate-200/70 shadow-xs",
            sizeClass,
            className
          )}
        >
          {svg}
        </div>
      );
    }
  }

  // 3. Domain favicon / logo lookup for unrecognized merchants with a website or clean brand domain
  const faviconFailed = Boolean(theme.domain && failedFaviconDomain === theme.domain);
  const enrichFailed = Boolean(theme.domain && failedEnrichDomain === theme.domain);
  const domainLogoUrl = theme.domain
    ? !faviconFailed
      ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(theme.domain)}&sz=128`
      : !enrichFailed
      ? `https://api.companyenrich.com/logo/${encodeURIComponent(theme.domain)}`
      : null
    : null;

  if (domainLogoUrl && theme.domain) {
    const currentDomain = theme.domain;
    return (
      <div
        className={cn(
          "relative shrink-0 overflow-hidden bg-white border border-violet-100 shadow-xs flex items-center justify-center",
          sizeClass,
          className
        )}
      >
        <img
          src={domainLogoUrl}
          alt={displayName}
          className="w-4/5 h-4/5 object-contain select-none"
          onLoad={(e) => {
            if (!faviconFailed && e.currentTarget.naturalWidth < 24) {
              setFailedFaviconDomain(currentDomain);
            }
          }}
          onError={() => {
            if (!faviconFailed) {
              setFailedFaviconDomain(currentDomain);
            } else {
              setFailedEnrichDomain(currentDomain);
            }
          }}
          loading="lazy"
        />
      </div>
    );
  }

  // 4. Crisp violet-indigo monogram fallback badge
  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${theme.accentColor} 0%, #4C1D95 100%)`,
      }}
      className={cn(
        "relative shrink-0 overflow-hidden shadow-xs border border-white/40 text-white font-black flex items-center justify-center select-none",
        sizeClass,
        className
      )}
    >
      {initials ? initials : <Repeat className="w-1/2 h-1/2" />}
    </div>
  );
}
