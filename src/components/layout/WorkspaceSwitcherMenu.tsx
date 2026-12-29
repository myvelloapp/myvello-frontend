"use client";

import React from "react";
import Link from "next/link";
import { Check, Plus } from "@/components/icons/SolarIcons";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { GROUP_FEATURE_CONFIG, GroupFeatureType } from "@/lib/groupFeatures";
import type { WorkspaceId, WorkspaceItem } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

interface WorkspaceSwitcherMenuProps {
  activeFeature: GroupFeatureType | null;
  activeWorkspaceId: WorkspaceId;
  workspaces: WorkspaceItem[];
  pathname: string;
  onSelectWorkspace: (id: WorkspaceId) => void;
  onClose: () => void;
  compact?: boolean;
  className?: string;
  style?: React.CSSProperties;
  menuRef?: React.RefObject<HTMLDivElement | null>;
  theme?: "emerald" | "violet" | "amber" | "maroon" | "obsidian";
}

/**
 * Shared feature-scoped workspace/group switcher popover used in both mobile Header and desktop Sidebar.
 */
export function WorkspaceSwitcherMenu({
  activeFeature,
  activeWorkspaceId,
  workspaces,
  pathname,
  onSelectWorkspace,
  onClose,
  compact = false,
  className,
  style,
  menuRef,
  theme = "emerald",
}: WorkspaceSwitcherMenuProps) {
  const isViolet = theme === "violet";
  const isAmber = theme === "amber";
  const isMaroon = theme === "maroon";
  const isObsidian = theme === "obsidian";
  const featureMeta = activeFeature ? GROUP_FEATURE_CONFIG[activeFeature] : null;
  const targetFeature: GroupFeatureType = activeFeature || "emi";
  const createHref = `/family/new?feature=${targetFeature}&returnTo=${encodeURIComponent(
    pathname || featureMeta?.routePrefix || "/emis"
  )}`;

  return (
    <div
      ref={menuRef}
      style={style}
      className={cn(
        "rounded-[22px] border overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200 select-none",
        isObsidian
          ? "bg-[#FDFBF7] shadow-[0_20px_50px_-12px_rgba(20,18,16,0.28)] border-[#E7DEC8]"
          : isViolet
          ? "bg-[#F3EFFC] shadow-[0_20px_50px_-12px_rgba(46,16,101,0.24)] border-[#DDD2FB]"
          : isAmber
          ? "bg-[#FFFCF5] shadow-[0_20px_50px_-12px_rgba(120,53,15,0.22)] border-[#F8DFAC]"
          : isMaroon
          ? "bg-[#FDF6F7] shadow-[0_20px_50px_-12px_rgba(74,13,29,0.24)] border-[#F2CBD5]"
          : "bg-[#EDF8F2] shadow-[0_20px_50px_-12px_rgba(2,54,27,0.22)] border-[#CBEFE0]",
        className
      )}
    >
      {/* Header Strip */}
      <div
        className={cn(
          "border-b flex items-center justify-between gap-2",
          isObsidian
            ? "bg-[#F6EFE0]/90 border-[#ECE2CB]"
            : isViolet
            ? "bg-[#EAE2FB]/90 border-[#DDD2FB]"
            : isAmber
            ? "bg-[#FFF3DC]/90 border-[#F8DFAC]"
            : isMaroon
            ? "bg-[#FAE6EB]/90 border-[#F5D5DC]"
            : "bg-[#E2F5EB]/90 border-[#CBEFE0]",
          compact ? "px-3 py-2" : "px-3.5 py-2"
        )}
      >
        <h3
          className={cn(
            "font-black tracking-tight truncate",
            isObsidian
              ? "text-[#141210]"
              : isViolet
              ? "text-[#1E1042]"
              : isAmber
              ? "text-[#451A03]"
              : isMaroon
              ? "text-[#4A0D1D]"
              : "text-[#02361B]",
            compact ? "text-[12.5px]" : "text-[13px]"
          )}
        >
          {featureMeta ? featureMeta.cardTitle : "Workspaces"}
        </h3>
        <span
          className={cn(
            "px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 leading-none",
            isObsidian
              ? "bg-[#F4F1EB] text-[#92400E] border-[#E7E5E0]"
              : isViolet
              ? "bg-[#F3EEFE] text-[#5B21B6] border-[#DDD2FB]"
              : isAmber
              ? "bg-[#FFF6E2] text-[#9A3412] border-[#F8DFAC]"
              : isMaroon
              ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]"
              : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
          )}
        >
          {workspaces.length} active
        </span>
      </div>

      {/* Active Feature Workspaces */}
      <div className="p-1.5 space-y-0.5 max-h-56 overflow-y-auto">
        {workspaces.map((w) => {
          const isSelected = activeWorkspaceId === w.id;
          const memberCount = w.members_count || 1;
          const rowSubtitle =
            w.type === "personal"
              ? "Only you"
              : `${memberCount} ${memberCount === 1 ? "member" : "members"}`;

          return (
            <button
              key={String(w.id)}
              type="button"
              onClick={() => {
                onSelectWorkspace(w.id);
                onClose();
              }}
              className={cn(
                "w-full flex items-center justify-between gap-2 rounded-[12px] text-left transition-all cursor-pointer touch-manipulation active:scale-[0.99] outline-none focus:outline-none select-none",
                compact ? "px-2 py-1.5" : "px-2.5 py-1.5",
                isSelected
                  ? isObsidian
                    ? "bg-[#EFE7D4] border border-[#DDD0B6] text-[#141210] shadow-2xs"
                    : isViolet
                    ? "bg-[#E5DCFC] border border-[#C4B5FD] text-[#1E1042] shadow-2xs"
                    : isAmber
                    ? "bg-[#FDECC8] border border-[#F6D794] text-[#451A03] shadow-2xs"
                    : isMaroon
                    ? "bg-[#F8DFE5] border border-[#EDB7C4] text-[#4A0D1D] shadow-2xs"
                    : "bg-[#D6F0E3] border border-[#9ADBB8] text-[#02361B] shadow-2xs"
                  : isObsidian
                  ? "bg-transparent hover:bg-[#F5EEDD] border border-transparent hover:border-[#E7DEC8] text-slate-700 hover:text-[#141210]"
                  : isViolet
                  ? "bg-transparent hover:bg-[#ECE5FD] border border-transparent hover:border-[#DDD2FB] text-slate-700 hover:text-[#1E1042]"
                  : isAmber
                  ? "bg-transparent hover:bg-[#FFF5E2] border border-transparent hover:border-[#F8DFAC] text-slate-700 hover:text-[#451A03]"
                  : isMaroon
                  ? "bg-transparent hover:bg-[#FAEBEF] border border-transparent hover:border-[#F5D5DC] text-slate-700 hover:text-[#4A0D1D]"
                  : "bg-transparent hover:bg-[#E2F5EB] border border-transparent hover:border-[#CBEFE0] text-slate-700 hover:text-[#02361B]"
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={cn(
                      "truncate leading-tight",
                      compact ? "text-xs" : "text-[12.5px]",
                      isSelected
                        ? isObsidian
                          ? "font-black text-[#141210]"
                          : isViolet
                          ? "font-black text-[#1E1042]"
                          : isAmber
                          ? "font-black text-[#451A03]"
                          : isMaroon
                          ? "font-black text-[#4A0D1D]"
                          : "font-black text-[#02361B]"
                        : "font-bold text-slate-800"
                    )}
                  >
                    {w.name}
                  </span>
                  {w.type === "personal" && (
                    <span
                      className={cn(
                        "text-[9.5px] font-bold px-1.5 py-0.5 rounded-full leading-none shrink-0",
                        isSelected
                          ? isObsidian
                            ? "bg-white text-[#92400E] border border-[#E7E5E0]"
                            : isViolet
                            ? "bg-white text-[#5B21B6] border border-[#DDD2FB]"
                            : isAmber
                            ? "bg-white text-[#B45309] border border-[#F6D794]"
                            : isMaroon
                            ? "bg-white text-[#881337] border border-[#F7E5E9]"
                            : "bg-white text-[#0E6A39] border border-[#CBEFE0]"
                          : "bg-slate-100 text-slate-500"
                      )}
                    >
                      Private
                    </span>
                  )}
                </div>
                <span className="text-[10.5px] font-medium text-slate-400 block leading-tight truncate">
                  {rowSubtitle}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isSelected && (
                  <span
                    className={cn(
                      "w-4.5 h-4.5 rounded-full flex items-center justify-center shrink-0 shadow-2xs",
                      isObsidian
                        ? "bg-[#1C1917] text-amber-300"
                        : isViolet
                        ? "bg-[#7C3AED] text-white"
                        : isAmber
                        ? "bg-[#EA580C] text-white"
                        : isMaroon
                        ? "bg-[#881337] text-white"
                        : "bg-[#1C9E30] text-white"
                    )}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[2.8]" />
                  </span>
                )}
                <MemberAvatarStack
                  members={w.members_preview}
                  count={w.members_count}
                  type={w.type}
                  size="sm"
                  theme={theme}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Create New Footer */}
      <div
        className={cn(
          "border-t flex items-center justify-between gap-2",
          isObsidian
            ? "bg-[#F6EFE0]/90 border-[#ECE2CB]"
            : isViolet
            ? "bg-[#EAE2FB]/90 border-[#DDD2FB]"
            : isAmber
            ? "bg-[#FFF3DC]/90 border-[#F8DFAC]"
            : isMaroon
            ? "bg-[#FAE6EB]/90 border-[#F5D5DC]"
            : "bg-[#E2F5EB]/90 border-[#CBEFE0]",
          compact ? "px-3 py-1.5" : "px-3.5 py-2"
        )}
      >
        <span
          className={cn(
            "text-slate-500 font-medium truncate",
            compact ? "text-[11px]" : "text-[11.5px]"
          )}
        >
          {compact ? "Need a group?" : "Need a new group?"}
        </span>

        <Link
          href={createHref}
          onClick={onClose}
          className={cn(
            "rounded-full font-bold inline-flex items-center gap-1 transition-all active:scale-95 touch-manipulation shrink-0 whitespace-nowrap",
            isObsidian
              ? "bg-[#F4F1EB] hover:bg-[#EAE5DC] text-[#1C1917]"
              : isViolet
              ? "bg-[#F3EEFE] hover:bg-[#E7DCFD] text-[#4C1D95]"
              : isAmber
              ? "bg-[#FFF6E2] hover:bg-[#FDEAC4] text-[#9A3412]"
              : isMaroon
              ? "bg-[#FCEEF1] hover:bg-[#F5D5DC] text-[#6B0F2B]"
              : "bg-[#E6F4EC] hover:bg-[#D8EFE2] text-[#024D27]",
            compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1 text-[11.5px]"
          )}
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Create New</span>
        </Link>
      </div>
    </div>
  );
}
