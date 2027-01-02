"use client";

import React, { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { FamilyMemberPreview } from "@/services/familyService";
import { WalletMoneyIcon, Home2Icon } from "@solar-icons/react/linear";

interface MemberAvatarStackProps {
  members?: FamilyMemberPreview[];
  count?: number;
  type?: "personal" | "family" | "all";
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  ringClass?: string;
  theme?: "emerald" | "violet" | "amber" | "maroon" | "obsidian";
  maxVisible?: number;
  overflowPosition?: "left" | "right";
}

type MemberAvatarTheme = "emerald" | "violet" | "amber" | "maroon" | "obsidian";

const THEME_GRADIENT_PALETTES: Record<MemberAvatarTheme, string[]> = {
  obsidian: [
    "from-[#44403C] to-[#1C1917] text-amber-300",
    "from-[#78350F] to-[#292524] text-amber-200",
    "from-[#57534E] to-[#1C1917] text-amber-300",
    "from-[#B45309] to-[#78350F] text-amber-100",
    "from-[#292524] to-[#0A0908] text-amber-300",
  ],
  maroon: [
    "from-[#9F1239] to-[#6B0F2B] text-white",
    "from-[#BE123C] to-[#881337] text-white",
    "from-[#E11D48] to-[#881337] text-white",
    "from-[#881337] to-[#4A0D1D] text-white",
    "from-[#B91C1C] to-[#7F1D1D] text-white",
  ],
  emerald: [
    "from-[#1C9E30] to-[#005E35] text-white",
    "from-emerald-600 to-teal-800 text-white",
    "from-teal-500 to-emerald-700 text-white",
    "from-green-600 to-emerald-800 text-white",
    "from-teal-600 to-teal-900 text-white",
  ],
  violet: [
    "from-[#8B5CF6] to-[#5B21B6] text-white",
    "from-[#7C3AED] to-[#4C1D95] text-white",
    "from-[#6366F1] to-[#4338CA] text-white",
    "from-[#A855F7] to-[#6B21A8] text-white",
    "from-[#6D28D9] to-[#2E1065] text-white",
  ],
  amber: [
    "from-[#FB923C] to-[#EA580C] text-white",
    "from-[#F59E0B] to-[#B45309] text-white",
    "from-[#EA580C] to-[#9A3412] text-white",
    "from-[#D97706] to-[#78350F] text-white",
    "from-[#F97316] to-[#C2410C] text-white",
  ],
};

function SingleAvatarItem({
  member,
  index,
  sizeClass,
  textSizeClass,
  ringClass,
  theme = "emerald",
}: {
  member: FamilyMemberPreview;
  index: number;
  sizeClass: string;
  textSizeClass: string;
  ringClass?: string;
  theme?: MemberAvatarTheme;
}) {
  const [imageError, setImageError] = useState(false);
  const initial = (member.name || "M").trim().charAt(0).toUpperCase();
  const palette = THEME_GRADIENT_PALETTES[theme] || THEME_GRADIENT_PALETTES.emerald;
  const gradient = palette[index % palette.length];
  const hasPhoto = Boolean(member.profile_photo && !imageError);

  return (
    <div
      className={cn(
        "relative rounded-full overflow-hidden shrink-0 shadow-2xs border border-white/60 transition-transform",
        sizeClass,
        ringClass || "ring-[1.5px] ring-white"
      )}
      title={member.name}
    >
      {hasPhoto ? (
        <Image
          src={member.profile_photo!}
          alt={member.name}
          fill
          unoptimized
          sizes="28px"
          className="object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <div
          className={cn(
            "w-full h-full flex items-center justify-center font-black select-none bg-gradient-to-tr leading-none",
            gradient,
            textSizeClass
          )}
        >
          {initial}
        </div>
      )}
    </div>
  );
}

export function MemberAvatarStack({
  members = [],
  count,
  type = "family",
  size = "md",
  className,
  ringClass,
  theme = "emerald",
  maxVisible = 5,
  overflowPosition = "right",
}: MemberAvatarStackProps) {
  const config = {
    xs: {
      avatar: "w-4.5 h-4.5",
      overlap: "-space-x-1",
      text: "text-[8px]",
      ring: "ring-[1.5px] ring-white",
      iconBox: "w-5 h-5 rounded-full",
      iconSize: "w-2.5 h-2.5",
    },
    sm: {
      avatar: "w-5 h-5",
      overlap: "-space-x-1.5",
      text: "text-[9px]",
      ring: "ring-[1.5px] ring-white",
      iconBox: "w-6 h-6 rounded-full",
      iconSize: "w-3 h-3",
    },
    md: {
      avatar: "w-6 h-6",
      overlap: "-space-x-1.5",
      text: "text-[10px]",
      ring: "ring-[1.5px] ring-white",
      iconBox: "w-7 h-7 rounded-full",
      iconSize: "w-3.5 h-3.5",
    },
    lg: {
      avatar: "w-7 h-7",
      overlap: "-space-x-2",
      text: "text-[10.5px]",
      ring: "ring-[1.6px] ring-white",
      iconBox: "w-7 h-7 rounded-full",
      iconSize: "w-3.5 h-3.5",
    },
  }[size];

  // Personal Vault always renders a dedicated Vault icon badge (avoiding duplicate personal profile photo)
  if (type === "personal" || !members || members.length === 0) {
    const isViolet = theme === "violet";
    const isAmber = theme === "amber";
    const isMaroon = theme === "maroon";
    const isObsidian = theme === "obsidian";
    return (
      <div
        className={cn(
          "text-white flex items-center justify-center shrink-0 shadow-2xs transition-transform",
          config.iconBox,
          ringClass ||
            (isObsidian
              ? type === "personal"
                ? "ring-[1.5px] ring-amber-300/75"
                : "ring-[1.5px] ring-stone-300/80"
              : isMaroon
              ? type === "personal"
                ? "ring-[1.5px] ring-[#E5A4B4]"
                : "ring-[1.5px] ring-[#F5D5DC]"
              : isViolet
              ? type === "personal"
                ? "ring-[1.5px] ring-violet-300/70"
                : "ring-[1.5px] ring-indigo-200/60"
              : isAmber
              ? type === "personal"
                ? "ring-[1.5px] ring-amber-300/70"
                : "ring-[1.5px] ring-orange-200/60"
              : type === "personal"
              ? "ring-[1.5px] ring-emerald-300/60"
              : "ring-[1.5px] ring-teal-200/50"),
          isObsidian
            ? type === "personal"
              ? "bg-gradient-to-tr from-[#1C1917] to-[#44403C]"
              : "bg-gradient-to-tr from-[#292524] to-[#0A0908]"
            : isMaroon
            ? type === "personal"
              ? "bg-gradient-to-tr from-[#9F1239] to-[#6B0F2B]"
              : "bg-gradient-to-tr from-[#881337] to-[#4A0D1D]"
            : isViolet
            ? type === "personal"
              ? "bg-gradient-to-tr from-[#8B5CF6] to-[#5B21B6]"
              : "bg-gradient-to-tr from-indigo-500 to-violet-700"
            : isAmber
            ? type === "personal"
              ? "bg-gradient-to-tr from-[#FB923C] to-[#EA580C]"
              : "bg-gradient-to-tr from-[#F59E0B] to-[#B45309]"
            : type === "personal"
            ? "bg-gradient-to-tr from-[#1C9E30] to-[#005E35]"
            : "bg-gradient-to-tr from-teal-600 to-emerald-700",
          className
        )}
        title={type === "personal" ? "Personal Vault" : "Family Workspace"}
      >
        {type === "personal" ? (
          <WalletMoneyIcon className={config.iconSize} strokeWidth={1.85} />
        ) : (
          <Home2Icon className={config.iconSize} strokeWidth={1.85} />
        )}
      </div>
    );
  }

  const safeMax = Math.max(1, maxVisible);
  const displayed = members.slice(0, safeMax);
  const totalCount = count || members.length;
  const remaining = Math.max(0, totalCount - displayed.length);

  const overflowBubble = remaining > 0 ? (
    <div
      className={cn(
        "relative z-10 rounded-full overflow-hidden shrink-0 shadow-2xs border border-white/60 bg-[#F4F1EB] text-[#141210] font-black flex items-center justify-center select-none tabular-nums px-1.5",
        size === "xs"
          ? "h-4.5 text-[8px]"
          : size === "lg"
          ? "h-7 text-[10px]"
          : size === "md"
          ? "h-6 text-[9.5px]"
          : "h-5 text-[9px]",
        ringClass || config.ring
      )}
      style={{
        minWidth:
          size === "xs" ? "18px" : size === "lg" ? "28px" : size === "md" ? "24px" : "20px",
      }}
      title={`${remaining} more member${remaining > 1 ? "s" : ""}`}
    >
      +{remaining}
    </div>
  ) : null;

  return (
    <div className={cn("flex items-center shrink-0", config.overlap, className)}>
      {overflowPosition === "left" && overflowBubble}

      {displayed.map((m, idx) => (
        <SingleAvatarItem
          key={m.id || idx}
          member={m}
          index={idx}
          sizeClass={config.avatar}
          textSizeClass={config.text}
          ringClass={ringClass || config.ring}
          theme={theme}
        />
      ))}

      {overflowPosition === "right" && overflowBubble}
    </div>
  );
}
