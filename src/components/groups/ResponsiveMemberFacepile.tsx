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
}

/**
 * Dynamically fits as many latest member avatars as the row width allows (up to 20).
 * When total members exceed what fits, shows `+N` overflow pill on the LEFT side,
 * followed by the most recent avatars, the overlapping `+` invite button, and total count.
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

  const avatarSize = 20; // matches MemberAvatarStack size="sm" (w-5 h-5)
  const overlap = 6; // matches -space-x-1.5
  const step = avatarSize - overlap; // 14px per extra item
  const labelText = `${totalCount} ${totalCount === 1 ? "Member" : "Members"}`;
  // Generous estimate for "30 Members" + ml-2 (8px) + safety padding
  const labelReserve = Math.ceil(labelText.length * 6.4) + 14;
  // Overlapping '+' invite button (w-6.5 = 26px, -ml-2 = -8px => +18px net width)
  const inviteReserve = canInvite ? 18 : 0;

  const availablePoolWidth =
    containerWidth > 0 ? containerWidth - labelReserve - inviteReserve : 180;

  const maxCandidate = Math.min(20, Math.max(1, members.length || 1));
  let computedMax = Math.floor((availablePoolWidth - avatarSize) / step) + 1;
  computedMax = Math.max(1, Math.min(maxCandidate, computedMax));

  // If totalCount exceeds what we can render, reserve space on the LEFT for "+N" pill
  if (totalCount > computedMax) {
    const remainingEst = totalCount - computedMax;
    const pillWidth = Math.max(22, `+${remainingEst}`.length * 6.5 + 10);
    const remainingForAvatars = availablePoolWidth - (pillWidth - overlap);
    computedMax = Math.max(
      1,
      Math.min(maxCandidate, Math.floor((remainingForAvatars - avatarSize) / step) + 1)
    );
  }

  return (
    <div ref={containerRef} className="w-full flex items-center min-w-0">
      <MemberAvatarStack
        members={members}
        count={totalCount}
        type="family"
        size="sm"
        theme="obsidian"
        maxVisible={computedMax}
        overflowPosition="left"
      />

      {canInvite && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInvite();
          }}
          aria-label={inviteAriaLabel}
          title="Invite member"
          className={cn(
            "relative z-10 -ml-2 w-6.5 h-6.5 rounded-full ring-[1.8px] ring-white border bg-[#F4F1EB] flex items-center justify-center shrink-0 transition-colors cursor-pointer active:scale-95 shadow-2xs",
            dividerClass,
            mutedClass,
            inviteHoverClass
          )}
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      )}

      <span
        className={cn(
          "ml-2 text-[10.5px] sm:text-[11px] font-semibold leading-none whitespace-nowrap shrink-0",
          mutedClass
        )}
      >
        {labelText}
      </span>
    </div>
  );
}
