"use client";

import React, { useState, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCheck,
  Trash2,
  ArrowRight,
  Menu,
  X,
  MoreHorizontal,
} from "@/components/icons/SolarIcons";
import { NavSettingsIcon } from "@/components/icons/NavIcons";
import { BellOffIcon as BellOffLinear } from "@solar-icons/react/linear";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BackButton } from "@/components/common/BackButton";
import { NotificationsSkeleton } from "@/components/notifications/NotificationsSkeleton";
import {
  NotificationFeedRow,
  buildNotificationFilterTabs,
  matchesNotificationFilter,
  navigateFromNotificationAction,
} from "@/components/notifications/NotificationFeedRow";
import { NotificationPreferencesModal } from "@/components/common/NotificationPreferencesModal";
import { useNotifications } from "@/context/NotificationContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useToast } from "@/context/ToastContext";
import { familyService } from "@/services/familyService";
import { NotificationItem } from "@/services/notificationService";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

function ClearReadConfirmModal({
  isOpen,
  count,
  isClearing,
  isSubscriptionTheme,
  isDocumentTheme = false,
  isVehicleTheme = false,
  isDashboardTheme = false,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  count: number;
  isClearing: boolean;
  isSubscriptionTheme: boolean;
  isDocumentTheme?: boolean;
  isVehicleTheme?: boolean;
  isDashboardTheme?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!isOpen) return null;
  const pickTheme = <T,>(emi: T, sub: T, doc: T, veh?: T, obs?: T): T =>
    isDashboardTheme && obs !== undefined
      ? obs
      : isVehicleTheme && veh !== undefined
      ? veh
      : isDocumentTheme
      ? doc
      : isSubscriptionTheme
      ? sub
      : emi;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-read-title"
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
      onClick={() => !isClearing && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-md rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden flex flex-col max-h-[92dvh] animate-sheet-up sm:animate-popup-enter",
          isDashboardTheme ? "bg-[#FAF8F4] border-[#E7E5E0]" : isVehicleTheme ? "bg-[#FDF6F7] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF8F1] border-amber-100/80" : isSubscriptionTheme ? "bg-[#F3EFFC] border-violet-100/80" : "bg-[#EDF8F2] border-emerald-100/80"
        )}
      >
        <div className="px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3 shrink-0">
          <div
            className={cn(
              "w-10 h-1 rounded-full mx-auto mb-3 sm:hidden",
              isDashboardTheme ? "bg-[#141210]/15" : isVehicleTheme ? "bg-[#4A0D1D]/15" : isDocumentTheme ? "bg-amber-950/15" : isSubscriptionTheme ? "bg-violet-950/15" : "bg-emerald-950/15"
            )}
          />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                id="clear-read-title"
                className={cn(
                  "text-[20px] font-black tracking-tight leading-tight",
                  pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                )}
              >
                Clear Read Reminders?
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Remove {count} read notification{count === 1 ? "" : "s"} from your feed.
              </p>
            </div>
            <button
              type="button"
              disabled={isClearing}
              onClick={onClose}
              aria-label="Close modal"
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/90 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 disabled:opacity-50",
                isDashboardTheme ? "text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)]" : isVehicleTheme ? "text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)]" : isDocumentTheme ? "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)]" : isSubscriptionTheme ? "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)]" : "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]"
              )}
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-6 pb-5">
          <div
            className={cn(
              "bg-white rounded-[20px] border border-rose-100/90 p-4 flex items-start gap-3",
              isDashboardTheme ? "shadow-[0_4px_20px_-6px_rgba(20,18,16,0.06)]" : isVehicleTheme ? "shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)]" : isDocumentTheme ? "shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)]" : isSubscriptionTheme ? "shadow-[0_4px_20px_-6px_rgba(46,16,101,0.06)]" : "shadow-[0_4px_20px_-6px_rgba(2,54,27,0.06)]"
            )}
          >
            <div className="w-10 h-10 rounded-[12px] bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
              <Trash2 className="w-4.5 h-4.5" />
            </div>
            <p className="text-xs text-slate-600 leading-relaxed pt-0.5">
              Dismissed read reminders will be permanently removed from your activity list.
            </p>
          </div>
        </div>

        <div
          className={cn(
            "px-4 sm:px-6 py-3.5 bg-white/95 backdrop-blur-md border-t pb-[max(0.875rem,env(safe-area-inset-bottom))] flex items-center gap-2.5",
            isDashboardTheme ? "border-[#E7E5E0]" : isVehicleTheme ? "border-[#F7E5E9]" : isDocumentTheme ? "border-amber-100/80" : isSubscriptionTheme ? "border-violet-100/80" : "border-emerald-100/80"
          )}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isClearing}
            className="flex-1 sm:flex-initial min-h-[44px] h-11 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isClearing}
            className="flex-1 min-h-[44px] h-11 px-5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.99] touch-manipulation disabled:opacity-60"
          >
            {isClearing ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Clearing...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Read</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function NotificationsPageContent() {
  const router = useRouter();
  const {
    switchWorkspace,
    refreshWorkspaces,
    isSubscriptionTheme,
    isDocumentTheme,
    isVehicleTheme,
    isDashboardTheme,
  } = useWorkspace();
  const pickTheme = <T,>(emi: T, sub: T, doc: T, veh?: T, obs?: T): T =>
    isDashboardTheme && obs !== undefined
      ? obs
      : isVehicleTheme && veh !== undefined
      ? veh
      : isDocumentTheme
      ? doc
      : isSubscriptionTheme
      ? sub
      : emi;
  const { showToast } = useToast();
  const {
    notifications,
    unreadCount,
    isLoading,
    filter,
    setFilter,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearRead,
  } = useNotifications();

  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [acceptingInviteId, setAcceptingInviteId] = useState<number | null>(null);
  const [acceptedInviteIds, setAcceptedInviteIds] = useState<Set<number>>(
    () => new Set<number>()
  );
  const [decliningInviteId, setDecliningInviteId] = useState<number | null>(null);

  const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState(false);
  const headerMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (
        headerMenuRef.current &&
        !headerMenuRef.current.contains(event.target as Node)
      ) {
        setIsHeaderMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsHeaderMenuOpen(false);
      }
    }

    if (isHeaderMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
      window.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isHeaderMenuOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("preferences") === "true") {
      Promise.resolve().then(() => setIsPreferencesOpen(true));
    }
  }, []);

  const readCount = React.useMemo(
    () => notifications.filter((n) => n.is_read).length,
    [notifications]
  );

  const tabs = React.useMemo(
    () => buildNotificationFilterTabs(notifications),
    [notifications]
  );

  const filteredNotifications = React.useMemo(() => {
    return notifications.filter((item) =>
      matchesNotificationFilter(item, filter)
    );
  }, [notifications, filter]);

  const handleItemClick = async (item: NotificationItem) => {
    if (!item.is_read) {
      await markAsRead(item.id);
    }
  };

  const handleActionClick = async (
    e: React.MouseEvent,
    item: NotificationItem
  ) => {
    e.stopPropagation();
    if (!item.is_read) {
      await markAsRead(item.id);
    }
    if (item.action_url) {
      navigateFromNotificationAction(item.action_url, router);
    }
  };

  const handleAcceptInvite = async (
    e: React.MouseEvent,
    item: NotificationItem,
    inviteId: number
  ) => {
    e.stopPropagation();
    setAcceptingInviteId(inviteId);
    try {
      const res = await familyService.acceptInvitationById(inviteId);
      if (!item.is_read) await markAsRead(item.id);
      showToast(
        res.family_name
          ? `Welcome to '${res.family_name}'!`
          : "Invitation accepted! Joined group."
      );

      setAcceptedInviteIds((prev) => {
        const next = new Set(prev);
        next.add(inviteId);
        next.add(item.id);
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
        // Invitation was already handled or expired on server
        setAcceptedInviteIds((prev) => {
          const next = new Set(prev);
          next.add(inviteId);
          next.add(item.id);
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
    item: NotificationItem,
    inviteId: number
  ) => {
    e.stopPropagation();
    setDecliningInviteId(inviteId);
    try {
      await familyService.declineInvitationById(inviteId);
      await deleteNotification(item.id);
      showToast("Invitation declined.");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_family"));
      }
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      showToast(
        errorObj.response?.data?.message || "Failed to decline invitation."
      );
    } finally {
      setDecliningInviteId(null);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    await deleteNotification(id);
    showToast("Reminder dismissed");
  };

  const handleMarkAll = async () => {
    await markAllAsRead();
    showToast("All reminders marked as read");
  };

  const handleConfirmClearRead = async () => {
    setIsClearing(true);
    try {
      await clearRead();
      setIsClearModalOpen(false);
      showToast("Cleared read reminders");
    } catch {
      showToast("Failed to clear read reminders.");
    } finally {
      setIsClearing(false);
    }
  };

  if (isLoading && notifications.length === 0) {
    return (
      <DashboardLayout>
        <NotificationsSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="relative pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-5 lg:pt-2 pb-12 sm:pb-16 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none min-h-dvh">
        <div className="relative z-10 max-w-[1360px] mx-auto flex flex-col gap-4 sm:gap-5">
          {/* 1. Mobile Top Bar (Matches My Groups & Loan Details exact spacing & buttons) */}
          <div className="lg:hidden flex items-center justify-between gap-3 pb-1">
            <div className="flex items-center gap-3 min-w-0">
              <BackButton fallback={pickTheme("/emis", "/subscriptions", "/documents", "/vehicles", "/dashboard")} />

              <div className="flex items-center gap-2 min-w-0">
                <h1
                  className={cn(
                    "text-[15px] sm:text-lg font-black tracking-tight truncate",
                    pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                  )}
                >
                  Reminders
                </h1>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500 text-white leading-none min-w-[18px] text-center shrink-0">
                    {unreadCount}
                  </span>
                )}
              </div>
            </div>

            {/* Right: Settings + More (Mark Read / Clear Read) + Hamburger Menu */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsPreferencesOpen(true)}
                aria-label="Reminder settings"
                title="Reminder settings"
                className={cn(
                  "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                  pickTheme(
                    "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]",
                    "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)]",
                    "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)]",
                    "text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)]",
                    "text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)]"
                  )
                )}
              >
                <NavSettingsIcon.Outline className="w-4.5 h-4.5" />
              </button>

              <div className="relative" ref={headerMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsHeaderMenuOpen((prev) => !prev)}
                  aria-label="Reminder actions"
                  aria-expanded={isHeaderMenuOpen}
                  title="More actions"
                  className={cn(
                    "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                    isDashboardTheme ? "text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)]" : isVehicleTheme ? "text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)]" : isDocumentTheme ? "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)]" : isSubscriptionTheme ? "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)]" : "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]",
                    isHeaderMenuOpen &&
                      pickTheme(
                        "ring-2 ring-emerald-500/20 border-emerald-300 text-emerald-700",
                        "ring-2 ring-violet-500/20 border-violet-300 text-[#6D28D9]",
                        "ring-2 ring-orange-500/20 border-orange-300 text-[#EA580C]",
                        "ring-2 ring-[#881337]/20 border-[#ECCBD4] text-[#881337]",
                        "ring-2 ring-amber-500/20 border-[#D8D1C4] text-[#92400E]"
                      )
                  )}
                >
                  <MoreHorizontal className="w-5 h-5" />
                </button>

                {isHeaderMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 z-50 w-52 bg-white rounded-[18px] shadow-[0_16px_40px_-8px_rgba(15,23,42,0.18)] border border-slate-200/80 p-1.5 text-left space-y-0.5 origin-top-right animate-dropdown-down">
                    <button
                      type="button"
                      disabled={unreadCount === 0}
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        handleMarkAll();
                      }}
                      className={cn(
                        "w-full min-h-[42px] px-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left",
                        unreadCount > 0
                          ? pickTheme(
                              "text-[#02361B] hover:bg-emerald-50/70",
                              "text-[#1E1042] hover:bg-violet-50/70",
                              "text-[#451A03] hover:bg-amber-50/70",
                              "text-[#4A0D1D] hover:bg-[#FDF6F7]",
                              "text-[#141210] hover:bg-[#FAF9F7]"
                            )
                          : "text-slate-400 opacity-60 cursor-not-allowed"
                      )}
                    >
                      <CheckCheck
                        className={cn(
                          "w-4 h-4 shrink-0",
                          pickTheme("text-[#0E6A39]", "text-[#6D28D9]", "text-[#EA580C]", "text-[#881337]", "text-[#B45309]")
                        )}
                      />
                      <span>Mark all as read</span>
                    </button>

                    {readCount > 0 && (
                      <>
                        <div className="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          onClick={() => {
                            setIsHeaderMenuOpen(false);
                            setIsClearModalOpen(true);
                          }}
                          className="w-full min-h-[42px] px-3 rounded-xl hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer touch-manipulation text-left"
                        >
                          <Trash2 className="w-4 h-4 shrink-0" />
                          <span>Clear read ({readCount})</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(
                      new CustomEvent("myvello:open_mobile_menu")
                    );
                  }
                }}
                aria-label="Open navigation menu"
                title="Menu"
                className={cn(
                  "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation",
                  pickTheme(
                    "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]",
                    "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)]",
                    "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)]",
                    "text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)]",
                    "text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)]"
                  )
                )}
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* 2. Desktop Heading & Clean Action Bar */}
          <div className="hidden lg:flex items-center justify-between gap-4 lg:pb-1">
            <div className="flex items-center gap-3 min-w-0">
              <h1
                className={cn(
                  "text-3xl font-black tracking-tight leading-tight",
                  pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                )}
              >
                Reminders
              </h1>
              {unreadCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
                  {unreadCount} unread
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAll}
                  className={cn(
                    "h-10 px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer active:scale-95",
                    pickTheme(
                      "bg-[#E9F9EF] hover:bg-[#DCF4E5] text-[#0E6A39] border-[#9ADBB8]",
                      "bg-[#EFE7FE] hover:bg-[#E4D5FD] text-[#5B21B6] border-[#DBC9FA]",
                      "bg-[#FFF3EB] hover:bg-[#FFE5D4] text-[#9A3412] border-orange-200/90",
                      "bg-[#FCEEF1] hover:bg-[#F7DCE2] text-[#881337] border-[#ECCBD4]",
                      "bg-[#F4F1EB] hover:bg-[#EAE5DC] text-[#92400E] border-[#D8D1C4]"
                    )
                  )}
                >
                  <CheckCheck className="w-3.5 h-3.5 stroke-[2.3]" />
                  <span>Mark all read</span>
                </button>
              )}

              {readCount > 0 && (
                <button
                  type="button"
                  onClick={() => setIsClearModalOpen(true)}
                  className="h-10 px-3.5 rounded-xl bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200/90 hover:border-rose-200 text-xs font-bold shadow-2xs inline-flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear read ({readCount})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsPreferencesOpen(true)}
                className={cn(
                  "h-10 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 text-xs font-bold shadow-2xs inline-flex items-center gap-1.5 transition-all cursor-pointer active:scale-95",
                  pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                )}
              >
                <NavSettingsIcon.Outline className="w-3.5 h-3.5 text-slate-500" />
                <span>Preferences</span>
              </button>
            </div>
          </div>

          {/* 3. Main Reminders Card Container (Exact rounded-[22px] EMI Detail & My Groups Theme) */}
          <div
            style={{ animationDelay: "60ms" }}
            className={cn(
              "animate-emi-calendar-in bg-white rounded-[22px] border overflow-hidden",
              pickTheme(
                "border-emerald-100/90 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]",
                "border-violet-100/90 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]",
                "border-amber-100/90 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]",
                "border-[#F7E5E9] shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]",
                "border-[#E7E5E0] shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]"
              )
            )}
          >
            {/* Filter Tabs Row (Exact 1:1 Pill Tabs matching EMI Detail & My Groups) */}
            <ScrollFadeRow
              className="border-b border-slate-100"
              scrollClassName="px-3 sm:px-6 pt-3 sm:pt-3.5 pb-2.5"
            >
              <div
                role="tablist"
                aria-label="Filter reminders by category"
                className="flex items-center gap-1.5 w-max min-w-full sm:w-auto animate-emi-stat-in"
              >
                {tabs.map((tab) => {
                  const isActive = filter === tab.key;
                  const useObsidianTab =
                    tab.key !== "emi_dues" &&
                    tab.key !== "garage_dues" &&
                    tab.key !== "sub_dues" &&
                    tab.key !== "doc_dues" &&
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
                      tab.key !== "garage_dues" &&
                      tab.key !== "doc_dues" &&
                      isSubscriptionTheme);
                  const useAmberTab =
                    tab.key === "doc_dues" ||
                    (tab.key !== "emi_dues" &&
                      tab.key !== "sub_dues" &&
                      tab.key !== "garage_dues" &&
                      isDocumentTheme);
                  const showRoseCount =
                    tab.key === "unread" && !isActive && tab.count > 0;

                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setFilter(tab.key)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-[12px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                        isActive
                          ? useObsidianTab
                            ? "bg-[#F4F1EB] text-[#141210] border-[#D8D1C4] font-bold shadow-2xs"
                            : useMaroonTab
                            ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9] font-bold shadow-2xs"
                            : useAmberTab
                            ? "bg-[#FFF3EB] text-[#9A3412] border-orange-200/90 font-bold shadow-2xs"
                            : useVioletTab
                            ? "bg-[#EFE7FE] text-[#5B21B6] border-[#DBC9FA] font-bold shadow-2xs"
                            : "bg-[#E9F9EF] text-[#02361B] border-[#9ADBB8] font-bold shadow-2xs"
                          : cn(
                              "bg-transparent border-transparent text-slate-600 hover:bg-slate-50 font-semibold",
                              pickTheme(
                                "hover:text-[#02361B]",
                                "hover:text-[#1E1042]",
                                "hover:text-[#451A03]",
                                "hover:text-[#4A0D1D]",
                                "hover:text-[#141210]"
                              )
                            )
                      )}
                    >
                      <span>{tab.label}</span>
                      {(tab.key !== "unread" || tab.count > 0) && (
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none min-w-[18px] text-center",
                            isActive
                              ? useObsidianTab
                                ? "bg-[#1C1917] text-amber-300"
                                : useMaroonTab
                                ? "bg-[#881337] text-white"
                                : useAmberTab
                                ? "bg-[#EA580C] text-white"
                                : useVioletTab
                                ? "bg-[#6D28D9] text-white"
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

            {/* Minimal Feed List */}
            {filteredNotifications.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-3 animate-emi-loan-in">
                <div
                  className={cn(
                    "w-13 h-13 rounded-2xl border flex items-center justify-center mx-auto animate-emi-thumb-pop",
                    pickTheme(
                      "bg-[#E9F9EF] border-[#CBEFE0] text-[#0E6A39]",
                      "bg-[#EFE7FE] border-[#DBC9FA] text-[#5B21B6]",
                      "bg-[#FFF3EB] border-orange-200/90 text-[#EA580C]",
                      "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]",
                      "bg-[#F4F1EB] border-[#E7E5E0] text-[#B45309]"
                    )
                  )}
                >
                  <BellOffLinear className="w-6 h-6" strokeWidth={1.65} />
                </div>
                <div className="space-y-1 max-w-xs mx-auto">
                  <h2
                    className={cn(
                      "text-base font-black",
                      pickTheme("text-[#02361B]", "text-[#1E1042]", "text-[#451A03]", "text-[#4A0D1D]", "text-[#141210]")
                    )}
                  >
                    All caught up!
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    No reminders in this view right now.
                  </p>
                </div>
                <div className="pt-1">
                  <Link href={pickTheme("/emis", "/subscriptions", "/documents", "/vehicles", "/dashboard")}>
                    <button
                      type="button"
                      className={cn(
                        "h-9 px-4 rounded-xl text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all touch-manipulation",
                        pickTheme(
                          "bg-[#0B8F3B] hover:bg-[#097A32] shadow-emerald-600/20",
                          "bg-[#6D28D9] hover:bg-[#5B21B6] shadow-violet-600/20",
                          "bg-[#EA580C] hover:bg-[#C2410C] shadow-orange-600/20",
                          "bg-[#881337] hover:bg-[#6B0F2B] shadow-[#881337]/20",
                          "bg-[#B45309] hover:bg-[#92400E] shadow-amber-700/25"
                        )
                      )}
                    >
                      <span>
                        {pickTheme(
                          "Open EMI Management",
                          "Open Subscription Management",
                          "Open Documents Vault",
                          "Open Garage Management",
                          "Back to Dashboard"
                        )}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredNotifications.map((item, idx) => (
                  <NotificationFeedRow
                    key={item.id}
                    item={item}
                    index={idx}
                    variant="full"
                    acceptingInviteId={acceptingInviteId}
                    decliningInviteId={decliningInviteId}
                    acceptedInviteIds={acceptedInviteIds}
                    onItemClick={handleItemClick}
                    onActionClick={handleActionClick}
                    onAcceptInvite={handleAcceptInvite}
                    onDeclineInvite={handleDeclineInvite}
                    onMarkRead={(e, id) => {
                      e.stopPropagation();
                      markAsRead(id);
                    }}
                    onDismiss={handleDelete}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ClearReadConfirmModal
        isOpen={isClearModalOpen}
        count={readCount}
        isClearing={isClearing}
        isSubscriptionTheme={isSubscriptionTheme}
        isDocumentTheme={isDocumentTheme}
        isVehicleTheme={isVehicleTheme}
        isDashboardTheme={isDashboardTheme}
        onClose={() => setIsClearModalOpen(false)}
        onConfirm={handleConfirmClearRead}
      />

      <NotificationPreferencesModal
        isOpen={isPreferencesOpen}
        onClose={() => setIsPreferencesOpen(false)}
        onSaved={(msg) => showToast(msg)}
      />
    </DashboardLayout>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout>
          <NotificationsSkeleton />
        </DashboardLayout>
      }
    >
      <NotificationsPageContent />
    </Suspense>
  );
}
