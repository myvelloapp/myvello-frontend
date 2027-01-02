"use client";

import React, { useEffect, useRef, useState } from "react";
import { Plus } from "@/components/icons/SolarIcons";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { FamilyMemberPreview } from "@/services/familyService";
import { cn } from "@/lib/utils";

interface ResponsiveMemberFacepileProps {
  members?: FamilyMemberPreview[];
  totalCount: number;
  canInvite: boolean;
  onInvite: () => void;
  inviteAriaLabel: string;
  inviteHoverClass: string;
  dividerClass: string;
  mutedClass: string;
  showInviteButton?: boolean;
  showCountLabel?: boolean;
  size?: "md" | "lg";
}

/**
 * Dynamically fits as many latest member avatars as the row width allows (up to 20).
 * When total members exceed what fits, shows `+N` overflow pill on the LEFT side,
 * followed by the most recent avatars, optional overlapping `+` invite button, and optional total count.
 */
export function ResponsiveMemberFacepile({
  members = [],
  totalCount,
  canInvite,
  onInvite,
  inviteAriaLabel,
  inviteHoverClass,
  dividerClass,
  mutedClass,
  showInviteButton = true,
  showCountLabel = true,
  size = "lg",
}: ResponsiveMemberFacepileProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => setContainerWidth(el.clientWidth);
    measure();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }

    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width ?? el.clientWidth;
      setContainerWidth(next);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const avatarSize = size === "md" ? 24 : 28; // md=w-6 h-6, lg=w-7 h-7
  const overlap = size === "md" ? 6 : 8; // md=-space-x-1.5, lg=-space-x-2
  const step = avatarSize - overlap;
  const labelText = `${totalCount} ${totalCount === 1 ? "Member" : "Members"}`;
  const labelReserve = showCountLabel ? Math.ceil(labelText.length * 6.8) + 16 : 2;
  const inviteReserve = canInvite && showInviteButton ? step : 0;

  const availablePoolWidth =
    containerWidth > 0 ? containerWidth - labelReserve - inviteReserve : 120;

  const maxCandidate = Math.min(20, Math.max(1, members.length || 1));
  let computedMax = Math.floor((availablePoolWidth - avatarSize) / step) + 1;
  computedMax = Math.max(1, Math.min(maxCandidate, computedMax));

  // If totalCount exceeds what we can render, reserve space on the LEFT for "+N" pill
  if (totalCount > computedMax) {
    const remainingEst = totalCount - computedMax;
    const pillWidth = Math.max(avatarSize, `+${remainingEst}`.length * 6.8 + 12);
    const remainingForAvatars = availablePoolWidth - (pillWidth - overlap);
    computedMax = Math.max(
      1,
      Math.min(maxCandidate, Math.floor((remainingForAvatars - avatarSize) / step) + 1)
    );
  }

  return (
    <div ref={containerRef} className="w-full flex items-center min-w-0">
      {canInvite ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInvite();
          }}
          aria-label={inviteAriaLabel}
          title="Invite member"
          className="group/facepile flex items-center shrink-0 cursor-pointer active:scale-[0.98] transition-transform touch-manipulation rounded-full focus:outline-none"
        >
          <MemberAvatarStack
            members={members}
            count={totalCount}
            type="family"
            size={size}
            theme="obsidian"
            maxVisible={computedMax}
            overflowPosition="left"
          />
          {showInviteButton && (
            <span
              className={cn(
                "relative z-10 -ml-2 w-7 h-7 rounded-full ring-[1.6px] ring-white border bg-[#F4F1EB] flex items-center justify-center shrink-0 transition-colors shadow-2xs",
                dividerClass,
                mutedClass,
                inviteHoverClass,
                "group-hover/facepile:bg-[#EAE3D7] group-hover/facepile:border-[#D8D1C4] group-hover/facepile:text-[#92400E]"
              )}
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </span>
          )}
        </button>
      ) : (
        <MemberAvatarStack
          members={members}
          count={totalCount}
          type="family"
          size={size}
          theme="obsidian"
          maxVisible={computedMax}
          overflowPosition="left"
        />
      )}

      {showCountLabel && (
        <span
          className={cn(
            "ml-2.5 text-[11px] sm:text-[11.5px] font-semibold leading-none whitespace-nowrap shrink-0",
            mutedClass
          )}
        >
          {labelText}
        </span>
      )}
    </div>
  );
}
