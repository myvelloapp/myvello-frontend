"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ChevronDown, Check, Plus } from "@/components/icons/SolarIcons";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { DASHBOARD_MODULE_META } from "@/components/dashboard/dashboardTypes";
import { normalizeGroupFeatures } from "@/lib/groupFeatures";
import type { WorkspaceId, WorkspaceItem } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

interface DashboardWorkspaceSwitcherProps {
  workspaces: WorkspaceItem[];
  activeWorkspaceId: WorkspaceId;
  onSelect: (id: WorkspaceId) => void;
  variant?: "hero-pill" | "desktop-pill";
}

interface DashboardWorkspaceMenuProps {
  workspaces: WorkspaceItem[];
  activeWorkspaceId: WorkspaceId;
  onSelect: (id: WorkspaceId) => void;
  onClose: () => void;
  className?: string;
  style?: React.CSSProperties;
  menuRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * Shared Obsidian + Gold "Switch Workspace" dropdown menu showing module category pills
 * (Garage, EMI, Sub, Doc) and the Manage Groups footer. Used in both mobile header and desktop sidebar.
 */
export function DashboardWorkspaceMenu({
  workspaces,
  activeWorkspaceId,
  onSelect,
  onClose,
  className,
  style,
  menuRef,
}: DashboardWorkspaceMenuProps) {
  return (
    <div
      ref={menuRef}
      style={style}
      className={cn(
        "bg-[#FDFBF7] rounded-[22px] border border-[#E7DEC8] shadow-[0_22px_50px_-12px_rgba(20,18,16,0.32)] overflow-hidden z-[9999] animate-in fade-in slide-in-from-top-2 duration-200",
        className
      )}
    >
      <div className="px-3.5 py-2.5 border-b border-[#ECE2CB] flex items-center justify-between gap-2 bg-[#F6EFE0]/90">
        <h3 className="text-[12.5px] font-black text-[#141210] tracking-tight">
          Switch Workspace
        </h3>
        <span className="px-2 py-0.5 rounded-full bg-[#FDFBF7] border border-[#E7DEC8] text-[10px] font-bold text-[#44403C]">
          {workspaces.length} active
        </span>
      </div>

      <div className="p-1.5 space-y-0.5 max-h-72 overflow-y-auto">
        {workspaces.map((w) => {
          const isSelected = w.id === activeWorkspaceId;
          const isGroup = w.type === "family";
          const groupFeatures = isGroup ? normalizeGroupFeatures(w.features) : [];

          return (
            <button
              key={String(w.id)}
              type="button"
              onClick={() => {
                onSelect(w.id);
                onClose();
              }}
              className={cn(
                "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[14px] text-left transition-all cursor-pointer active:scale-[0.99] touch-manipulation",
                isSelected
                  ? "bg-[#EFE7D4] border border-[#DDD0B6] text-[#141210]"
                  : "hover:bg-[#F5EEDD] border border-transparent text-slate-800"
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-bold truncate leading-snug text-[#141210]">
                  {w.name}
                </p>

                {isGroup ? (
                  <div className="flex items-center gap-1 flex-wrap mt-0.5">
                    {groupFeatures.map((f) => (
                      <span
                        key={f}
                        className={cn(
                          "inline-flex items-center gap-1 px-1.5 py-[1px] rounded-full text-[9px] font-extrabold border leading-tight",
                          DASHBOARD_MODULE_META[f].tagClass
                        )}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: DASHBOARD_MODULE_META[f].dotColor }}
                        />
                        {DASHBOARD_MODULE_META[f].shortTag}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] font-medium text-slate-400 leading-tight mt-0.5">
                    All 4 modules • Only you
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isSelected && (
                  <span className="w-5 h-5 rounded-full bg-[#1C1917] text-amber-300 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <MemberAvatarStack
                  members={w.members_preview}
                  count={w.members_count}
                  type={w.type}
                  size="sm"
                  theme="obsidian"
                />
              </div>
            </button>
          );
        })}
      </div>

      <div className="p-2 border-t border-[#ECE2CB] bg-[#F6EFE0]/90">
        <Link
          href="/family"
          onClick={onClose}
          className="w-full h-8.5 rounded-[12px] bg-[#FDFBF7] hover:bg-[#EFE7D4] border border-[#E7DEC8] text-[11px] font-bold text-[#1C1917] flex items-center justify-center gap-1.5 transition-colors"
        >
          <Plus className="w-3.5 h-3.5 text-[#B45309]" />
          <span>Manage Groups</span>
        </Link>
      </div>
    </div>
  );
}

/**
 * Global single workspace switcher for /dashboard.
 * Shows Personal (default) + all groups with compact colored module tags (Garage, EMI, Sub, Doc).
 */
export function DashboardWorkspaceSwitcher({
  workspaces,
  activeWorkspaceId,
  onSelect,
  variant = "hero-pill",
}: DashboardWorkspaceSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number; width: number } | null>(null);
  const [triggerRect, setTriggerRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const highlightBtnRef = useRef<HTMLButtonElement>(null);
  const openedAtRef = useRef<number>(0);

  useEffect(() => {
    if (!isOpen) {
      setMenuPos(null);
      setTriggerRect(null);
      return;
    }
    openedAtRef.current = Date.now();
    const syncPos = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      setTriggerRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
      const width = Math.min(window.innerWidth - 24, window.innerWidth >= 640 ? 292 : 276);
      setMenuPos({
        top: rect.bottom + 8,
        right: Math.max(12, window.innerWidth - rect.right),
        width,
      });
    };
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        menuRef.current?.contains(target) ||
        highlightBtnRef.current?.contains(target)
      ) {
        return;
      }
      if (Date.now() - openedAtRef.current < 120) return;
      setIsOpen(false);
    };
    syncPos();
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("resize", syncPos);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("resize", syncPos);
    };
  }, [isOpen]);

  const active =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const isHero = variant === "hero-pill";

  return (
    <div ref={containerRef} className="relative pointer-events-auto">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Switch workspace"
        title="Switch workspace"
        className={cn(
          "flex items-center gap-2 transition-all cursor-pointer active:scale-[0.98] touch-manipulation select-none backdrop-blur-md",
          isHero
            ? cn(
                "h-11 px-3 sm:px-3.5 rounded-[15px] sm:rounded-[16px] border bg-[#F6EFE0] border-[#DDD0B6] text-[#141210]",
                isOpen
                  ? "ring-2 ring-amber-500/15 shadow-sm"
                  : "shadow-[0_6px_18px_-4px_rgba(0,0,0,0.24)]"
              )
            : "h-10 pl-2 pr-3.5 rounded-[15px] bg-[#F6EFE0] border border-[#DDD0B6] shadow-xs max-w-[260px]"
        )}
      >
        <MemberAvatarStack
          members={active?.members_preview}
          count={active?.members_count}
          type={active?.type || "personal"}
          size="sm"
          theme="obsidian"
        />

        <span
          className={cn(
            "font-extrabold text-[13px] text-[#141210] truncate text-left",
            isHero ? "max-w-[130px] sm:max-w-[170px]" : "max-w-[180px]"
          )}
        >
          {active?.name || "Personal Vault"}
        </span>

        <ChevronDown
          className={cn(
            "w-4 h-4 text-slate-400 transition-transform shrink-0",
            isOpen && "rotate-180 text-[#B45309]"
          )}
        />
      </button>

      {isOpen &&
        menuPos &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <div
              aria-hidden="true"
              onClick={() => {
                if (Date.now() - openedAtRef.current < 140) return;
                setIsOpen(false);
              }}
              className="fixed inset-0 z-[85] bg-[#141210]/45 backdrop-blur-xs animate-popup-backdrop"
            />
            {triggerRect && (
              <button
                ref={highlightBtnRef}
                type="button"
                onClick={() => setIsOpen(false)}
                style={{
                  position: "fixed",
                  top: triggerRect.top,
                  left: triggerRect.left,
                  width: triggerRect.width,
                  height: triggerRect.height,
                  zIndex: 90,
                }}
                className={cn(
                  "flex items-center gap-2 transition-all cursor-pointer active:scale-[0.98] touch-manipulation select-none bg-[#F6EFE0] border border-[#B45309] text-[#141210] ring-2 ring-[#F59E0B]/45 shadow-[0_10px_28px_-6px_rgba(20,18,16,0.45)]",
                  isHero
                    ? "px-3 sm:px-3.5 rounded-[15px] sm:rounded-[16px]"
                    : "pl-2 pr-3.5 rounded-[15px]"
                )}
                aria-label="Close workspace switcher"
              >
                <MemberAvatarStack
                  members={active?.members_preview}
                  count={active?.members_count}
                  type={active?.type || "personal"}
                  size="sm"
                  theme="obsidian"
                />
                <span
                  className={cn(
                    "font-extrabold text-[13px] text-[#141210] truncate text-left",
                    isHero ? "max-w-[130px] sm:max-w-[170px]" : "max-w-[180px]"
                  )}
                >
                  {active?.name || "Personal Vault"}
                </span>
                <ChevronDown className="w-4 h-4 rotate-180 text-[#B45309] shrink-0" />
              </button>
            )}
            <DashboardWorkspaceMenu
              menuRef={menuRef}
              workspaces={workspaces}
              activeWorkspaceId={activeWorkspaceId}
              onSelect={onSelect}
              onClose={() => setIsOpen(false)}
              className="fixed"
              style={{ top: menuPos.top, right: menuPos.right, width: menuPos.width, zIndex: 90 }}
            />
          </>,
          document.body
        )}
    </div>
  );
}
