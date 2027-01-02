"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import {
  Menu,
  CheckCheck,
  ChevronRight,
  ChevronDown,
  Crown,
  X,
} from "@/components/icons/SolarIcons";
import { normalizePlanId } from "@/components/admin/PlanBadge";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
import { BellOffIcon as BellOffLinear } from "@solar-icons/react/linear";
import { Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import { NavRemindersIcon, NavSettingsIcon } from "@/components/icons/NavIcons";
import { useNotifications } from "@/context/NotificationContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAppNavigation } from "@/context/NavigationContext";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useToast } from "@/context/ToastContext";
import { BackButton } from "@/components/common/BackButton";
import {
  NotificationFeedRow,
  buildNotificationFilterTabs,
  matchesNotificationFilter,
  navigateFromNotificationAction,
} from "@/components/notifications/NotificationFeedRow";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { WorkspaceSwitcherMenu } from "@/components/layout/WorkspaceSwitcherMenu";
import { familyService } from "@/services/familyService";
import { NotificationItem, type NotificationFilter } from "@/services/notificationService";
import {
  detectedEventService,
  type DetectedEventRecord,
} from "@/services/detectedEventService";
import {
  buildDraftFromExtractedEvent,
  saveScannedEmiDraft,
  buildSubscriptionDraftFromEvent,
  saveScannedSubscriptionDraft,
} from "@/lib/omniParser";
import { listenQuickSync } from "@/lib/quickSync";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

const SmartDiscoveriesSheet = dynamic(
  () =>
    import("@/components/capture/SmartDiscoveriesSheet").then(
      (mod) => mod.SmartDiscoveriesSheet
    ),
  { ssr: false }
);

const ReceiptDropzoneModal = dynamic(
  () =>
    import("@/components/capture/ReceiptDropzoneModal").then(
      (mod) => mod.ReceiptDropzoneModal
    ),
  { ssr: false }
);

interface HeaderProps {
  onOpenMobileMenu?: () => void;
  isPopupMode?: boolean;
  hideNotifications?: boolean;
  hideOnMobile?: boolean;
}

export function Header({
  onOpenMobileMenu,
  isPopupMode = false,
  hideNotifications = false,
  hideOnMobile = false,
}: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { goBack } = useAppNavigation();
  const { user } = useAuth();
  const flags = useFeatureFlags();
  const activePlanId = normalizePlanId(
    (user as { current_plan_id?: string } | null)?.current_plan_id
  );
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();
  const { showToast } = useToast();
  const {
    activeFeature,
    activeWorkspace,
    workspaces,
    switchWorkspace,
    refreshWorkspaces,
    isDashboardTheme,
    isSubscriptionTheme,
    isDocumentTheme,
    isVehicleTheme,
  } = useWorkspace();
  const activeUiTheme = isDashboardTheme
    ? "obsidian"
    : isSubscriptionTheme
    ? "violet"
    : isDocumentTheme
    ? "amber"
    : isVehicleTheme
    ? "maroon"
    : "emerald";
  const showWorkspaceSelector = !isPopupMode && activeFeature !== null;
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [discoveries, setDiscoveries] = useState<DetectedEventRecord[]>([]);
  const [isDiscoveriesOpen, setIsDiscoveriesOpen] = useState(false);
  const [isDropzoneOpen, setIsDropzoneOpen] = useState(false);

  const scopedDiscoveryModule = pathname?.startsWith("/emis")
    ? "emi"
    : pathname?.startsWith("/subscriptions")
    ? "subscription"
    : "all";

  const visibleDiscoveries = useMemo(
    () =>
      scopedDiscoveryModule === "all"
        ? discoveries
        : discoveries.filter((ev) => ev.suggested_module === scopedDiscoveryModule),
    [discoveries, scopedDiscoveryModule]
  );

  const loadDiscoveries = useCallback(async () => {
    try {
      const res = await detectedEventService.getEvents({
        status: "pending_review",
        per_page: 50,
      });
      setDiscoveries(res.events || []);
    } catch {
      // keep existing state on transient error
    }
  }, []);

  useEffect(() => {
    if (hideNotifications) return;
    const raf = window.requestAnimationFrame(() => {
      void loadDiscoveries();
    });
    const unsub = listenQuickSync(["discoveries"], () => {
      void loadDiscoveries();
    });
    return () => {
      window.cancelAnimationFrame(raf);
      unsub();
    };
  }, [hideNotifications, loadDiscoveries]);
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);
  const [workspaceMenuPos, setWorkspaceMenuPos] = useState<{ top: number; right: number } | null>(null);
  const [workspaceTriggerRect, setWorkspaceTriggerRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [acceptingInviteId, setAcceptingInviteId] = useState<number | null>(null);
  const [decliningInviteId, setDecliningInviteId] = useState<number | null>(null);
  const [acceptedInviteIds, setAcceptedInviteIds] = useState<Set<number>>(() => new Set<number>());
  const [notifTab, setNotifTab] = useState<NotificationFilter>("all");
  const [isPopupExiting, setIsPopupExiting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const workspaceDropdownRef = useRef<HTMLDivElement>(null);
  const workspaceMenuRef = useRef<HTMLDivElement>(null);
  const workspaceHighlightBtnRef = useRef<HTMLButtonElement>(null);
  const workspaceOpenedAtRef = useRef<number>(0);

  // Sync with popup closing event (e.g. if Esc pressed or triggered from page)
  useEffect(() => {
    if (!isPopupMode) return;
    const handleClosingEvent = () => {
      setIsPopupExiting(true);
    };
    window.addEventListener("myvello:popup_closing", handleClosingEvent);
    return () => window.removeEventListener("myvello:popup_closing", handleClosingEvent);
  }, [isPopupMode]);

  const handleClosePopup = useCallback(() => {
    if (isPopupExiting) return;
    setIsPopupExiting(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:popup_closing"));
    }
    setTimeout(() => {
      const returnPath = pathname.startsWith("/family")
        ? "/family"
        : isDashboardTheme
        ? "/dashboard"
        : isSubscriptionTheme || pathname.startsWith("/subscriptions")
        ? "/subscriptions"
        : isDocumentTheme || pathname.startsWith("/documents")
        ? "/documents"
        : isVehicleTheme || pathname.startsWith("/vehicles")
        ? "/vehicles"
        : "/emis";
      goBack({ fallback: returnPath });
    }, 220);
  }, [isPopupExiting, goBack, pathname, isDashboardTheme, isSubscriptionTheme, isDocumentTheme, isVehicleTheme]);

  const isHeroRootPage =
    pathname === "/emis" ||
    pathname === "/subscriptions" ||
    pathname === "/documents" ||
    pathname === "/vehicles";

  // Mobile App Back Button: Visible on secondary/sub-pages, hidden on primary home screen
  const isMainPage =
    pathname === "/emis" ||
    pathname === "/subscriptions" ||
    pathname === "/documents" ||
    pathname === "/vehicles" ||
    pathname === "/dashboard" ||
    pathname === "/";
  const showBackButton = !isMainPage;

  // Close notifications dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!isNotificationsOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isNotificationsOpen]);

  // Close workspace dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!isWorkspaceOpen) {
      setWorkspaceMenuPos(null);
      setWorkspaceTriggerRect(null);
      return;
    }

    workspaceOpenedAtRef.current = Date.now();
    const syncPos = () => {
      if (!workspaceDropdownRef.current) return;
      const rect = workspaceDropdownRef.current.getBoundingClientRect();
      setWorkspaceTriggerRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
      setWorkspaceMenuPos({
        top: rect.bottom + 4,
        right: Math.max(12, window.innerWidth - rect.right),
      });
    };

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        workspaceDropdownRef.current?.contains(target) ||
        workspaceMenuRef.current?.contains(target) ||
        workspaceHighlightBtnRef.current?.contains(target)
      ) {
        return;
      }
      if (Date.now() - workspaceOpenedAtRef.current < 120) return;
      setIsWorkspaceOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsWorkspaceOpen(false);
      }
    };

    syncPos();
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", syncPos);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", syncPos);
    };
  }, [isWorkspaceOpen]);

  const filteredPopoverNotifications = useMemo(
    () =>
      notifications.filter((item) => matchesNotificationFilter(item, notifTab)),
    [notifications, notifTab]
  );

  const popoverTabs = useMemo(
    () => buildNotificationFilterTabs(notifications),
    [notifications]
  );

  const handleItemClick = async (n: NotificationItem) => {
    if (!n.is_read) {
      await markAsRead(n.id);
    }
    setIsNotificationsOpen(false);
    if (n.action_url) {
      navigateFromNotificationAction(n.action_url, router);
    } else if (n.emi_id) {
      router.push(`/emis/${n.emi_id}`);
    }
  };

  const handleActionClick = async (e: React.MouseEvent, n: NotificationItem) => {
    e.stopPropagation();
    if (!n.is_read) {
      await markAsRead(n.id);
    }
    setIsNotificationsOpen(false);
    if (n.action_url) {
      navigateFromNotificationAction(n.action_url, router);
    }
  };

  const handleAcceptInvite = async (
    e: React.MouseEvent,
    n: NotificationItem,
    inviteId: number
  ) => {
    e.stopPropagation();
    setAcceptingInviteId(inviteId);
    try {
      const res = await familyService.acceptInvitationById(inviteId);
      if (!n.is_read) await markAsRead(n.id);
      showToast(
        res.family_name
          ? `Welcome to '${res.family_name}'!`
          : "Invitation accepted! Joined group."
      );
      setAcceptedInviteIds((prev) => {
        const next = new Set(prev);
        next.add(inviteId);
        next.add(n.id);
        return next;
      });
      await refreshWorkspaces();
      if (res.family_id) {
        switchWorkspace(res.family_id, res.features?.[0]);
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { status?: number; data?: { message?: string } } };
      const status = apiErr?.response?.status;
      if (status === 404 || status === 409 || status === 410) {
        setAcceptedInviteIds((prev) => {
          const next = new Set(prev);
          next.add(inviteId);
          next.add(n.id);
          return next;
        });
        showToast(apiErr?.response?.data?.message || "Invitation was already processed.");
      } else {
        showToast(apiErr?.response?.data?.message || "Could not accept invitation. Please try again.");
      }
    } finally {
      setAcceptingInviteId(null);
    }
  };

  const handleDeclineInvite = async (
    e: React.MouseEvent,
    n: NotificationItem,
    inviteId: number
  ) => {
    e.stopPropagation();
    setDecliningInviteId(inviteId);
    try {
      await familyService.declineInvitationById(inviteId);
      await deleteNotification(n.id);
      showToast("Invitation declined.");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_family"));
      }
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      showToast(errorObj.response?.data?.message || "Failed to decline invitation.");
    } finally {
      setDecliningInviteId(null);
    }
  };

  const handleDismissNotification = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    await deleteNotification(id);
    showToast("Reminder dismissed");
  };

  return (
    <>
      <header
      className={cn(
        "min-h-18 sm:min-h-18 lg:min-h-20 pt-[max(env(safe-area-inset-top,0px),0.625rem)] pb-1.5 sm:pt-0 sm:pb-0 px-3.5 sm:px-6 lg:px-8 items-center justify-between select-none pointer-events-none",
        hideOnMobile ? "hidden lg:flex" : "flex",
        isHeroRootPage
          ? "fixed top-0 left-0 right-0 z-[15] lg:z-30 lg:sticky lg:left-auto lg:right-auto"
          : "sticky top-0 z-30"
      )}
    >
      {/* Left side: Mobile Back / Menu Button (Omitted in popup mode) */}
      <div className="flex items-center gap-2 pointer-events-auto">
        {!isPopupMode && (
          <div className="lg:hidden flex items-center gap-2">
            {showBackButton ? (
              <BackButton variant="header" />
            ) : isHeroRootPage && onOpenMobileMenu ? (
              <button
                type="button"
                onClick={onOpenMobileMenu}
                className={cn(
                  "relative w-9.5 h-9.5 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0",
                  isDashboardTheme
                    ? "shadow-[0_4px_14px_-4px_rgba(20,18,16,0.45)]"
                    : isSubscriptionTheme
                    ? "shadow-[0_4px_14px_-4px_rgba(46,16,101,0.45)]"
                    : isDocumentTheme
                    ? "shadow-[0_4px_14px_-4px_rgba(120,53,15,0.45)]"
                    : isVehicleTheme
                    ? "shadow-[0_4px_14px_-4px_rgba(74,13,29,0.5)]"
                    : "shadow-[0_4px_14px_-4px_rgba(2,54,27,0.45)]"
                )}
                aria-label="Open account menu"
                title={user?.name || "Menu"}
              >
                <span
                  className={cn(
                    "w-full h-full rounded-full border-2 overflow-hidden flex items-center justify-center",
                    isDashboardTheme
                      ? "bg-[#141210] border-[#FCD34D]"
                      : isSubscriptionTheme
                      ? "bg-[#1E1042] border-[#C4B5FD]"
                      : isDocumentTheme
                      ? "bg-[#451A03] border-[#FDBA74]"
                      : isVehicleTheme
                      ? "bg-[#4A0D1D] border-[#FDA4AF]"
                      : "bg-[#02361B] border-[#6EE7B7]"
                  )}
                >
                  {user?.profile_photo ? (
                    <Image
                      src={user.profile_photo}
                      alt={user?.name || "Account"}
                      width={38}
                      height={38}
                      unoptimized
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <span
                      className={cn(
                        "w-full h-full rounded-full text-xs font-black flex items-center justify-center",
                        isDashboardTheme
                          ? "bg-gradient-to-tr from-[#44403C] to-[#141210] text-amber-300"
                          : isSubscriptionTheme
                          ? "bg-gradient-to-tr from-[#8B5CF6] to-[#4C1D95] text-white"
                          : isDocumentTheme
                          ? "bg-gradient-to-tr from-[#FB923C] to-[#C2410C] text-white"
                          : isVehicleTheme
                          ? "bg-gradient-to-tr from-[#9F1239] to-[#4A0D1D] text-white"
                          : "bg-gradient-to-tr from-[#1C9E30] to-[#005E35] text-white"
                      )}
                    >
                      {user?.name ? user.name.trim().charAt(0).toUpperCase() : "J"}
                    </span>
                  )}
                </span>

                {flags.enforce_plan_limits && activePlanId !== "free" && (
                  <span
                    aria-label={activePlanId === "ultra" ? "Ultra Account" : "Pro Account"}
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center shadow-xs",
                      activePlanId === "ultra"
                        ? "bg-[#141210] border-[1.5px] border-[#FCD34D] text-[#FCD34D]"
                        : "bg-[#FCD34D] border-[1.5px] border-[#141210] text-[#141210]"
                    )}
                  >
                    <Crown className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            ) : null}
          </div>
        )}
      </div>

      {/* Right side: Workspace Selector & Notification Bell */}
      <div className="flex items-center gap-2 sm:gap-2.5 justify-end pointer-events-auto">
        {/* Workspace Selector (Visible only on feature pages: EMI, Subscriptions, Documents) */}
        {showWorkspaceSelector && (
          <div ref={workspaceDropdownRef} className="relative lg:hidden">
          <button
            type="button"
            onClick={() => {
              setIsWorkspaceOpen(!isWorkspaceOpen);
              if (isNotificationsOpen) setIsNotificationsOpen(false);
            }}
            className={cn(
              "h-11 px-3 sm:px-3.5 rounded-[15px] sm:rounded-[16px] backdrop-blur-md transition-all cursor-pointer flex items-center gap-2 select-none touch-manipulation active:scale-[0.98] border",
              isDashboardTheme
                ? "bg-[#F6EFE0] border-[#DDD0B6] text-[#141210]"
                : isSubscriptionTheme
                ? "bg-[#EAE2FB] border-[#C4B5FD] text-[#1E1042]"
                : isDocumentTheme
                ? "bg-[#FFF3DC] border-[#F6D794] text-[#451A03]"
                : isVehicleTheme
                ? "bg-[#FAE6EB] border-[#EDB7C4] text-[#4A0D1D]"
                : "bg-[#E2F5EB] border-[#9ADBB8] text-[#02361B]",
              isWorkspaceOpen
                ? ""
                : "shadow-[0_6px_18px_-4px_rgba(0,0,0,0.24)]"
            )}
            aria-label="Switch workspace"
            title="Switch workspace"
          >
            <MemberAvatarStack
              members={activeWorkspace.members_preview}
              count={activeWorkspace.members_count}
              type={activeWorkspace.type}
              size="sm"
              theme={activeUiTheme}
            />
            <span className="font-extrabold text-[13px] text-slate-800 truncate max-w-[140px] sm:max-w-[170px] text-left">
              {activeWorkspace.name}
            </span>
            <ChevronDown
              className={cn(
                "w-4 h-4 text-slate-400 transition-transform shrink-0",
                isWorkspaceOpen &&
                  (isDashboardTheme
                    ? "rotate-180 text-[#B45309]"
                    : isSubscriptionTheme
                    ? "rotate-180 text-violet-700"
                    : isDocumentTheme
                    ? "rotate-180 text-orange-700"
                    : isVehicleTheme
                    ? "rotate-180 text-[#881337]"
                    : "rotate-180 text-emerald-700")
              )}
            />
          </button>

          {/* Workspace Switcher Popover (Portaled with themed blur backdrop) */}
          {isWorkspaceOpen &&
            workspaceMenuPos &&
            typeof document !== "undefined" &&
            createPortal(
              <>
                <div
                  aria-hidden="true"
                  onClick={() => {
                    if (Date.now() - workspaceOpenedAtRef.current < 140) return;
                    setIsWorkspaceOpen(false);
                  }}
                  className={cn(
                    "fixed inset-0 z-[85] backdrop-blur-xs animate-popup-backdrop",
                    isDashboardTheme
                      ? "bg-[#141210]/45"
                      : isSubscriptionTheme
                      ? "bg-[#1E1042]/45"
                      : isDocumentTheme
                      ? "bg-[#451A03]/45"
                      : isVehicleTheme
                      ? "bg-[#4A0D1D]/45"
                      : "bg-[#02361B]/45"
                  )}
                />
                {workspaceTriggerRect && (
                  <button
                    ref={workspaceHighlightBtnRef}
                    type="button"
                    onClick={() => setIsWorkspaceOpen(false)}
                    style={{
                      position: "fixed",
                      top: workspaceTriggerRect.top,
                      left: workspaceTriggerRect.left,
                      width: workspaceTriggerRect.width,
                      height: workspaceTriggerRect.height,
                      zIndex: 90,
                    }}
                    className={cn(
                      "px-3 sm:px-3.5 rounded-[15px] sm:rounded-[16px] flex items-center gap-2 select-none touch-manipulation cursor-pointer active:scale-[0.98] transition-all border",
                      isDashboardTheme
                        ? "bg-[#F6EFE0] border-[#DDD0B6] text-[#141210]"
                        : isSubscriptionTheme
                        ? "bg-[#EAE2FB] border-[#C4B5FD] text-[#1E1042]"
                        : isDocumentTheme
                        ? "bg-[#FFF3DC] border-[#F6D794] text-[#451A03]"
                        : isVehicleTheme
                        ? "bg-[#FAE6EB] border-[#EDB7C4] text-[#4A0D1D]"
                        : "bg-[#E2F5EB] border-[#9ADBB8] text-[#02361B]"
                    )}
                    aria-label="Close workspace switcher"
                  >
                    <MemberAvatarStack
                      members={activeWorkspace.members_preview}
                      count={activeWorkspace.members_count}
                      type={activeWorkspace.type}
                      size="sm"
                      theme={activeUiTheme}
                    />
                    <span className="font-extrabold text-[13px] truncate max-w-[140px] sm:max-w-[170px] text-left">
                      {activeWorkspace.name}
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 rotate-180 shrink-0",
                        isDashboardTheme
                          ? "text-[#B45309]"
                          : isSubscriptionTheme
                          ? "text-violet-700"
                          : isDocumentTheme
                          ? "text-orange-700"
                          : isVehicleTheme
                          ? "text-[#881337]"
                          : "text-emerald-700"
                      )}
                    />
                  </button>
                )}
                <WorkspaceSwitcherMenu
                  menuRef={workspaceMenuRef}
                  activeFeature={activeFeature}
                  activeWorkspaceId={activeWorkspace.id}
                  workspaces={workspaces}
                  pathname={pathname}
                  theme={activeUiTheme}
                  onSelectWorkspace={(id) => switchWorkspace(id)}
                  onClose={() => setIsWorkspaceOpen(false)}
                  className="fixed w-[300px] sm:w-[325px] max-w-[calc(100vw-24px)]"
                  style={{ top: workspaceMenuPos.top, right: workspaceMenuPos.right, zIndex: 90 }}
                />
              </>,
              document.body
            )}
        </div>
        )}

        {/* Desktop Smart Discoveries Icon (left of Notification Bell, monochrome, scoped count > 0) */}
        {!hideNotifications && visibleDiscoveries.length > 0 && (
          <div className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => {
                setIsDiscoveriesOpen(true);
                if (isNotificationsOpen) setIsNotificationsOpen(false);
                if (isWorkspaceOpen) setIsWorkspaceOpen(false);
              }}
              className={cn(
                "relative w-10 h-10 sm:w-11 sm:h-11 rounded-[14px] sm:rounded-[16px] backdrop-blur-md transition-all cursor-pointer flex items-center justify-center active:scale-[0.98] touch-manipulation",
                isDiscoveriesOpen
                  ? isDashboardTheme
                    ? "bg-[#141210] text-amber-300 shadow-[0_4px_16px_-4px_rgba(20,18,16,0.45)] border border-[#292524]"
                    : isSubscriptionTheme
                    ? "bg-[#7C3AED] text-white shadow-[0_4px_16px_-4px_rgba(124,58,237,0.45)] border border-[#6D28D9]"
                    : isDocumentTheme
                    ? "bg-[#EA580C] text-white shadow-[0_4px_16px_-4px_rgba(234,88,12,0.45)] border border-[#C2410C]"
                    : isVehicleTheme
                    ? "bg-[#881337] text-white shadow-[0_4px_16px_-4px_rgba(136,19,55,0.45)] border border-[#6B0F2B]"
                    : "bg-[#1C9E30] text-white shadow-[0_4px_16px_-4px_rgba(28,158,48,0.4)] border border-[#119230]"
                  : "bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 shadow-[0_4px_16px_-4px_rgba(15,23,42,0.08)] border border-white/60"
              )}
              aria-label="Open Smart Discoveries"
              title="Smart Discoveries"
            >
              <Sparkles className="w-[19px] h-[19px] stroke-[1.9]" />
              <span
                className={cn(
                  "absolute top-0.5 right-0.5 sm:top-1 sm:right-1 min-w-[16px] h-[16px] px-1 rounded-full text-white text-[9px] font-black leading-none flex items-center justify-center ring-2 ring-white shadow-xs",
                  isDashboardTheme
                    ? "bg-[#B45309]"
                    : isSubscriptionTheme
                    ? "bg-[#7C3AED]"
                    : isDocumentTheme
                    ? "bg-[#EA580C]"
                    : isVehicleTheme
                    ? "bg-[#881337]"
                    : "bg-[#009345]"
                )}
              >
                {visibleDiscoveries.length > 9 ? "9+" : visibleDiscoveries.length}
              </span>
            </button>
          </div>
        )}

        {/* Notification Bell (Desktop popover; omitted when hideNotifications is true or in popup mode) */}
        {!hideNotifications && (
          <div ref={containerRef} className="relative hidden lg:block">
          <button
            onClick={() => {
              setIsNotificationsOpen(!isNotificationsOpen);
              if (isWorkspaceOpen) setIsWorkspaceOpen(false);
            }}
            className={cn(
              "relative w-10 h-10 sm:w-11 sm:h-11 rounded-[14px] sm:rounded-[16px] backdrop-blur-md transition-all cursor-pointer flex items-center justify-center active:scale-[0.98] touch-manipulation",
              isNotificationsOpen
                ? isDashboardTheme
                  ? "bg-[#141210] text-amber-300 shadow-[0_4px_16px_-4px_rgba(20,18,16,0.45)] border border-[#292524]"
                  : isSubscriptionTheme
                  ? "bg-[#7C3AED] text-white shadow-[0_4px_16px_-4px_rgba(124,58,237,0.45)] border border-[#6D28D9]"
                  : isDocumentTheme
                  ? "bg-[#EA580C] text-white shadow-[0_4px_16px_-4px_rgba(234,88,12,0.45)] border border-[#C2410C]"
                  : isVehicleTheme
                  ? "bg-[#881337] text-white shadow-[0_4px_16px_-4px_rgba(136,19,55,0.45)] border border-[#6B0F2B]"
                  : "bg-[#1C9E30] text-white shadow-[0_4px_16px_-4px_rgba(28,158,48,0.4)] border border-[#119230]"
                : "bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 shadow-[0_4px_16px_-4px_rgba(15,23,42,0.08)] border border-white/60"
            )}
            aria-label="View notifications"
          >
            {isNotificationsOpen ? (
              <NavRemindersIcon.Active className="w-5 h-5 scale-105 transition-transform duration-200" />
            ) : (
              <NavRemindersIcon.Outline className="w-5 h-5 transition-transform duration-200" />
            )}
            {unreadCount > 0 && (
              <span
                className={cn(
                  "absolute top-0.5 right-0.5 sm:top-1 sm:right-1 min-w-[16px] h-[16px] px-1 rounded-full text-white text-[9px] font-black leading-none flex items-center justify-center ring-2 ring-white shadow-xs",
                  isDashboardTheme
                    ? "bg-[#B45309]"
                    : isSubscriptionTheme
                    ? "bg-[#7C3AED]"
                    : isDocumentTheme
                    ? "bg-[#EA580C]"
                    : isVehicleTheme
                    ? "bg-[#881337]"
                    : "bg-[#009345]"
                )}
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {/* Reminders Popover (Synced 1:1 with /notifications UI & rules) */}
          {isNotificationsOpen && (
            <div
              className={cn(
                "absolute right-0 top-13 sm:top-14 w-[400px] sm:w-[440px] max-w-[calc(100vw-24px)] bg-white rounded-[22px] border border-slate-200/85 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200",
                isDashboardTheme ? "shadow-[0_20px_50px_-12px_rgba(20,18,16,0.22)]" : isDocumentTheme ? "shadow-[0_20px_50px_-12px_rgba(120,53,15,0.22)]" : isSubscriptionTheme ? "shadow-[0_20px_50px_-12px_rgba(46,16,101,0.22)]" : isVehicleTheme ? "shadow-[0_20px_50px_-12px_rgba(74,13,29,0.24)]" : "shadow-[0_20px_50px_-12px_rgba(2,54,27,0.22)]"
              )}
            >
              {/* Header */}
              <div className="px-4 py-3 bg-white border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <h3
                    className={cn(
                      "text-[15px] font-black tracking-tight truncate",
                      isDashboardTheme ? "text-[#141210]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : isVehicleTheme ? "text-[#4A0D1D]" : "text-[#02361B]"
                    )}
                  >
                    Reminders
                  </h3>
                  {unreadCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10.5px] font-extrabold border border-rose-200 shrink-0">
                      {unreadCount} unread
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full border text-[10.5px] font-bold shrink-0",
                        isDashboardTheme ? "bg-[#F4F1EB] text-[#92400E] border-[#DFD8C8]" : isDocumentTheme ? "bg-[#FFF3EB] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DBC9FA]" : isVehicleTheme ? "bg-[#FCEEF1] text-[#881337] border-[#F5D5DC]" : "bg-[#E9F9EF] text-[#0E6A39] border-[#CBEFE0]"
                      )}
                    >
                      All read
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await markAllAsRead();
                        showToast("All reminders marked as read");
                      }}
                      className={cn(
                        "h-8 px-3 rounded-full border inline-flex items-center gap-1 text-[11px] font-bold transition-colors cursor-pointer active:scale-95",
                        isDashboardTheme ? "bg-[#F4F1EB] hover:bg-[#EBE5DA] text-[#92400E] border-[#DFD8C8]" : isDocumentTheme ? "bg-[#FFF3EB] hover:bg-[#FFE5D4] text-[#9A3412] border-[#FED7AA]" : isSubscriptionTheme ? "bg-[#EFE7FE] hover:bg-[#E4D5FD] text-[#5B21B6] border-[#DBC9FA]" : isVehicleTheme ? "bg-[#FCEEF1] hover:bg-[#F5D5DC] text-[#881337] border-[#E9B8C3]" : "bg-[#E9F9EF] hover:bg-[#DCF4E5] text-[#0E6A39] border-[#9ADBB8]"
                      )}
                      title="Mark all as read"
                    >
                      <CheckCheck className="w-3.5 h-3.5 stroke-[2.3]" />
                      <span>Read all</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsNotificationsOpen(false)}
                    className={cn(
                      "w-8 h-8 rounded-[11px] bg-slate-50 hover:bg-slate-100 text-slate-500 flex items-center justify-center transition-colors cursor-pointer active:scale-95",
                      isDashboardTheme ? "hover:text-[#141210]" : isDocumentTheme ? "hover:text-[#451A03]" : isSubscriptionTheme ? "hover:text-[#1E1042]" : isVehicleTheme ? "hover:text-[#4A0D1D]" : "hover:text-[#02361B]"
                    )}
                    aria-label="Close"
                  >
                    <X className="w-4 h-4 stroke-[2.2]" />
                  </button>
                </div>
              </div>

              {/* Filter Pill Tabs (Exact 1:1 continuity with /notifications) */}
              <ScrollFadeRow
                className="border-b border-slate-100 bg-white"
                scrollClassName="px-4 py-2"
              >
                <div role="tablist" aria-label="Filter reminders" className="flex items-center gap-1.5">
                  {popoverTabs.map((tab) => {
                    const isActive = notifTab === tab.key;
                    const useObsidianTab =
                      tab.key !== "emi_dues" &&
                      tab.key !== "sub_dues" &&
                      tab.key !== "doc_dues" &&
                      tab.key !== "garage_dues" &&
                      isDashboardTheme;
                    const useMaroonTab =
                      tab.key === "garage_dues" ||
                      (tab.key !== "emi_dues" &&
                        tab.key !== "sub_dues" &&
                        tab.key !== "doc_dues" &&
                        isVehicleTheme);
                    const useVioletTab =
                      tab.key === "sub_dues" ||
                      (tab.key !== "emi_dues" &&
                        tab.key !== "doc_dues" &&
                        tab.key !== "garage_dues" &&
                        isSubscriptionTheme);
                    const useAmberTab =
                      tab.key === "doc_dues" ||
                      (tab.key !== "emi_dues" &&
                        tab.key !== "sub_dues" &&
                        tab.key !== "garage_dues" &&
                        isDocumentTheme);
                    const showRoseCount = tab.key === "unread" && !isActive && tab.count > 0;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setNotifTab(tab.key)}
                        className={cn(
                          "px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                          isActive
                            ? useObsidianTab
                              ? "bg-[#F4F1EB] text-[#141210] border-[#DFD8C8] font-bold shadow-2xs"
                              : useMaroonTab
                              ? "bg-[#FCEEF1] text-[#881337] border-[#ECCBD4] font-bold shadow-2xs"
                              : useVioletTab
                              ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DBC9FA] font-bold shadow-2xs"
                              : useAmberTab
                              ? "bg-[#FFF4DB] text-[#9A3412] border-[#F8DFAC] font-bold shadow-2xs"
                              : "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8] font-bold shadow-2xs"
                            : cn(
                                "bg-transparent border-transparent text-slate-600 hover:bg-slate-50 font-semibold",
                                isDashboardTheme
                                  ? "hover:text-[#141210]"
                                  : isSubscriptionTheme
                                  ? "hover:text-[#1E1042]"
                                  : isDocumentTheme
                                  ? "hover:text-[#451A03]"
                                  : isVehicleTheme
                                  ? "hover:text-[#4A0D1D]"
                                  : "hover:text-[#02361B]"
                              )
                        )}
                      >
                        <span>{tab.label}</span>
                        {(tab.key !== "unread" || tab.count > 0) && (
                          <span
                            className={cn(
                              "px-1.5 py-0.5 rounded-full text-[9.5px] font-bold leading-none min-w-[16px] text-center",
                              isActive
                                ? useMaroonTab
                                  ? "bg-[#881337] text-white"
                                  : useVioletTab
                                  ? "bg-[#6D28D9] text-white"
                                  : useAmberTab
                                  ? "bg-[#EA580C] text-white"
                                  : "bg-[#1C9E30] text-white"
                                : showRoseCount
                                ? "bg-rose-500 text-white"
                                : "bg-slate-100 text-slate-500"
                            )}
                          >
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </ScrollFadeRow>

              {/* Reminders Feed List */}
              <div className="divide-y divide-slate-100 max-h-[390px] overflow-y-auto overscroll-contain bg-white">
                {filteredPopoverNotifications.slice(0, 8).map((item, idx) => (
                  <NotificationFeedRow
                    key={item.id}
                    item={item}
                    index={idx}
                    variant="compact"
                    acceptingInviteId={acceptingInviteId}
                    decliningInviteId={decliningInviteId}
                    acceptedInviteIds={acceptedInviteIds}
                    onItemClick={handleItemClick}
                    onActionClick={handleActionClick}
                    onAcceptInvite={handleAcceptInvite}
                    onDeclineInvite={handleDeclineInvite}
                    onMarkRead={async (e, id) => {
                      e.stopPropagation();
                      await markAsRead(id);
                    }}
                    onDismiss={handleDismissNotification}
                  />
                ))}

                {/* Empty State */}
                {filteredPopoverNotifications.length === 0 && (
                  <div className="py-10 px-4 text-center bg-white">
                    <div
                      className={cn(
                        "w-12 h-12 rounded-2xl border flex items-center justify-center mx-auto mb-2.5",
                        isDashboardTheme ? "bg-[#F4F1EB] border-[#E7E5E0] text-[#B45309]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA] text-[#9A3412]" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DBC9FA] text-[#5B21B6]" : "bg-[#E9F9EF] border-[#CBEFE0] text-[#0E6A39]"
                      )}
                    >
                      <BellOffLinear className="w-5 h-5" strokeWidth={1.65} />
                    </div>
                    <p
                      className={cn(
                        "text-xs font-black",
                        isDashboardTheme ? "text-[#141210]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : isVehicleTheme ? "text-[#4A0D1D]" : "text-[#02361B]"
                      )}
                    >
                      All caught up!
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      No reminders in this view right now.
                    </p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div
                className={cn(
                  "px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs",
                  isDashboardTheme ? "bg-[#FAF8F4]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : isVehicleTheme ? "bg-[#FDF6F7]" : "bg-[#FAFCFB]"
                )}
              >
                <Link
                  href="/notifications"
                  onClick={() => setIsNotificationsOpen(false)}
                  className={cn(
                    "font-bold inline-flex items-center gap-1 text-[11.5px] transition-all hover:gap-1.5",
                    isDashboardTheme ? "text-[#92400E] hover:text-[#141210]" : isDocumentTheme ? "text-[#9A3412] hover:text-[#451A03]" : isSubscriptionTheme ? "text-[#5B21B6] hover:text-[#1E1042]" : isVehicleTheme ? "text-[#881337] hover:text-[#4A0D1D]" : "text-[#0E6A39] hover:text-[#02361B]"
                  )}
                >
                  <span>Open Reminders</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>

                <Link
                  href="/notifications?preferences=true"
                  onClick={() => setIsNotificationsOpen(false)}
                  className={cn(
                    "w-8 h-8 rounded-full text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-colors",
                    isDocumentTheme ? "hover:text-[#451A03]" : isSubscriptionTheme ? "hover:text-[#1E1042]" : "hover:text-[#02361B]"
                  )}
                  title="Reminder Preferences"
                  aria-label="Reminder Preferences"
                >
                  <NavSettingsIcon.Outline className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
        )}

        {/* Mobile Menu Trigger (Drawer) - Omitted in popup mode & hero root routes (/emis, /subscriptions) */}
        {!isPopupMode && !isHeroRootPage && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden w-11 h-11 rounded-[15px] sm:rounded-[16px] bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 shadow-[0_4px_16px_-4px_rgba(15,23,42,0.08)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation"
            aria-label="Open navigation menu"
            title="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        {/* Popup Close Button (Visible in popup mode) */}
        {isPopupMode && (
          <button
            type="button"
            onClick={handleClosePopup}
            disabled={isPopupExiting}
            className={cn(
              "w-10 h-10 sm:w-11 sm:h-11 rounded-[14px] sm:rounded-[16px] bg-white/90 hover:bg-white text-slate-500 hover:text-slate-900 shadow-[0_4px_16px_-4px_rgba(15,23,42,0.08)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-slate-300",
              isPopupExiting ? "animate-popup-exit pointer-events-none" : "animate-popup-enter"
            )}
            aria-label="Close popup and return to EMIs"
            title="Close (Esc)"
          >
            <X className="w-5 h-5 stroke-[2.2]" />
          </button>
        )}
      </div>

      {/* Desktop Header Smart Discoveries Modal */}
      {isDiscoveriesOpen && (
        <SmartDiscoveriesSheet
          isOpen={isDiscoveriesOpen}
          onClose={() => setIsDiscoveriesOpen(false)}
          module={scopedDiscoveryModule}
          theme={
            scopedDiscoveryModule === "emi"
              ? "emerald"
              : scopedDiscoveryModule === "subscription"
              ? "violet"
              : "obsidian"
          }
          events={visibleDiscoveries}
          onRefresh={() => {
            void loadDiscoveries();
          }}
          onOpenScanModal={() => setIsDropzoneOpen(true)}
          onEditDiscovery={(event) => {
            if (event.suggested_module === "emi") {
              saveScannedEmiDraft(
                buildDraftFromExtractedEvent(event.extracted_data, {
                  discoveryId: event.id,
                  source: event.source,
                })
              );
              router.push("/emis/new?from_scan=1");
            } else {
              saveScannedSubscriptionDraft(
                buildSubscriptionDraftFromEvent(event.extracted_data, {
                  discoveryId: event.id,
                  source: event.source,
                })
              );
              router.push("/subscriptions/new?from_scan=1");
            }
          }}
          onApprovalSuccess={() => {
            void loadDiscoveries();
          }}
        />
      )}

      {isDropzoneOpen && (
        <ReceiptDropzoneModal
          isOpen={isDropzoneOpen}
          onClose={() => setIsDropzoneOpen(false)}
          onSuccess={() => {
            void loadDiscoveries();
            setIsDiscoveriesOpen(true);
          }}
          theme={
            scopedDiscoveryModule === "emi"
              ? "emerald"
              : scopedDiscoveryModule === "subscription"
              ? "violet"
              : "obsidian"
          }
          defaultModule={
            scopedDiscoveryModule === "emi"
              ? "emi"
              : scopedDiscoveryModule === "subscription"
              ? "subscription"
              : "auto"
          }
        />
      )}
    </header>
    </>
  );
}
