"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { ChevronRight, X } from "lucide-react";
import {
  notificationService,
  NotificationItem,
  NotificationFilter,
} from "@/services/notificationService";
import { useAuth } from "@/modules/authentication/AuthContext";
import {
  isWindowDocumentTheme,
  isWindowSubscriptionTheme,
  useWorkspace,
} from "@/context/WorkspaceContext";
import {
  NotificationArtworkTile,
  navigateFromNotificationAction,
  normalizeNotificationText,
  resolveNotificationVisuals,
} from "@/components/notifications/NotificationFeedRow";
import { cn } from "@/lib/utils";

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  isLoading: boolean;
  filter: NotificationFilter;
  setFilter: (filter: NotificationFilter) => void;
  fetchNotifications: (filterOverrideOrSilent?: NotificationFilter | boolean, isSilent?: boolean) => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: number) => Promise<void>;
  clearRead: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// Helper for deep equality checking of notifications to avoid unnecessary virtual DOM re-renders & page flicker
function areNotificationsEqual(a: NotificationItem[], b: NotificationItem[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const itemA = a[i];
    const itemB = b[i];
    if (
      itemA.id !== itemB.id ||
      itemA.is_read !== itemB.is_read ||
      itemA.title !== itemB.title ||
      itemA.message !== itemB.message ||
      itemA.type !== itemB.type ||
      itemA.timestamp !== itemB.timestamp ||
      itemA.action_url !== itemB.action_url ||
      itemA.action_label !== itemB.action_label ||
      itemA.trigger_key !== itemB.trigger_key ||
      itemA.emi_id !== itemB.emi_id ||
      itemA.subscription_id !== itemB.subscription_id ||
      itemA.emi?.id !== itemB.emi?.id ||
      itemA.emi?.loan_name !== itemB.emi?.loan_name ||
      itemA.emi?.loan_category !== itemB.emi?.loan_category ||
      itemA.emi?.lender_name !== itemB.emi?.lender_name ||
      itemA.discovery?.id !== itemB.discovery?.id ||
      itemA.discovery?.loan_category !== itemB.discovery?.loan_category ||
      itemA.subscription?.id !== itemB.subscription?.id
    ) {
      return false;
    }
  }
  return true;
}

function IncomingNotificationBanner({
  item,
  isVioletWindow,
  isAmberWindow = false,
  onClick,
  onDismiss,
}: {
  item: NotificationItem;
  isVioletWindow: boolean;
  isAmberWindow?: boolean;
  onClick: () => void;
  onDismiss: () => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const visuals = resolveNotificationVisuals(item, isVioletWindow);

  useEffect(() => {
    if (isHovered) return;
    const toastTimer = setTimeout(() => {
      onDismiss();
    }, 6500);
    return () => clearTimeout(toastTimer);
  }, [isHovered, onDismiss, item.id]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-[max(0.75rem,calc(0.5rem+env(safe-area-inset-top)))] inset-x-3.5 max-w-[420px] mx-auto sm:top-20 sm:right-8 sm:left-auto sm:w-[392px] sm:max-w-[calc(100vw-4rem)] sm:mx-0 z-[100] animate-in fade-in slide-in-from-top-4 duration-300 select-none"
    >
      <div
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={cn(
          "p-3.5 sm:p-4 rounded-[22px] bg-white/95 backdrop-blur-xl border transition-all cursor-pointer flex items-start gap-3 sm:gap-3.5 group ring-4 active:scale-[0.99] touch-manipulation",
          isAmberWindow
            ? "border-amber-200/85 hover:border-amber-300 hover:bg-white shadow-[0_16px_42px_-10px_rgba(120,53,15,0.22)] ring-amber-500/10"
            : isVioletWindow
            ? "border-violet-200/85 hover:border-violet-300 hover:bg-white shadow-[0_16px_42px_-10px_rgba(46,16,101,0.22)] ring-violet-500/10"
            : "border-emerald-200/85 hover:border-emerald-300 hover:bg-white shadow-[0_16px_42px_-10px_rgba(2,54,27,0.18)] ring-emerald-500/10"
        )}
      >
        <NotificationArtworkTile
          item={item}
          visuals={visuals}
          isSubscriptionTheme={isVioletWindow}
          compact
          showUnreadDot={!item.is_read}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-[9.5px] font-bold border leading-none shrink-0",
                  visuals.typeMeta.pillClass
                )}
              >
                {visuals.typeMeta.label}
              </span>
              <span className="text-[10.5px] sm:text-[11px] text-slate-400 font-medium truncate">
                Just now
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss();
              }}
              className="w-6 h-6 min-w-[24px] min-h-[24px] rounded-full text-slate-300 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer shrink-0 -mr-1 -mt-0.5 active:scale-95 touch-manipulation"
              aria-label="Dismiss notification alert"
            >
              <X className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
          </div>

          <h4
            className={cn(
              "text-[13px] sm:text-[13.5px] font-black tracking-tight transition-colors line-clamp-1 mt-1",
              isAmberWindow
                ? "text-[#451A03] group-hover:text-[#9A3412]"
                : visuals.useVioletAccent || isVioletWindow
                ? "text-[#1E1042] group-hover:text-[#5B21B6]"
                : "text-[#02361B] group-hover:text-[#0E6A39]"
            )}
          >
            {normalizeNotificationText(item.title)}
          </h4>

          <p className="text-[11px] sm:text-[11.5px] text-slate-500 font-medium line-clamp-2 mt-0.5 leading-snug">
            {normalizeNotificationText(item.message)}
          </p>

          {item.action_label && (
            <div className="mt-2 flex items-center">
              <span
                className={cn(
                  "h-6.5 px-3 rounded-full border text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors",
                  isAmberWindow
                    ? "bg-[#FFF3EB] group-hover:bg-[#FFE5D4] text-[#9A3412] border-orange-200/90"
                    : visuals.useVioletAccent || isVioletWindow
                    ? "bg-[#EFE7FE] group-hover:bg-[#E4D5FD] text-[#5B21B6] border-[#DBC9FA]"
                    : "bg-[#E9F9EF] group-hover:bg-[#DCF4E5] text-[#0E6A39] border-[#9ADBB8]/70"
                )}
              >
                <span>{normalizeNotificationText(item.action_label)}</span>
                <ChevronRight className="w-3 h-3 stroke-[2.4]" />
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { isSubscriptionTheme, isDocumentTheme } = useWorkspace();
  const isVioletWindow = isWindowSubscriptionTheme(isSubscriptionTheme, pathname);
  const isAmberWindow = isWindowDocumentTheme(isDocumentTheme, pathname);
  const userId = user?.id ?? null;
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [incomingToast, setIncomingToast] = useState<NotificationItem | null>(null);

  const notificationsRef = useRef<NotificationItem[]>(notifications);
  const unreadCountRef = useRef<number>(unreadCount);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  useEffect(() => {
    unreadCountRef.current = unreadCount;
  }, [unreadCount]);

  const prevUnreadCountRef = useRef<number>(0);
  const isInitialLoadRef = useRef<boolean>(true);
  const isFetchingRef = useRef<boolean>(false);
  const lastFetchAtRef = useRef<number>(0);
  const syncedPushUserIdRef = useRef<number | null>(null);

  // Broadcast helper for real-time multi-tab syncing
  const broadcastSync = (type: string) => {
    try {
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        const channel = new BroadcastChannel("myvello_notifications");
        channel.postMessage({ type, timestamp: Date.now() });
        channel.close();
      }
    } catch {
      // ignore
    }
  };

  const fetchNotifications = useCallback(
    async (filterOverrideOrSilent?: NotificationFilter | boolean, isSilentParam?: boolean) => {
      // Normalize parameter: supports fetchNotifications(true) or fetchNotifications(filter, true)
      const isSilent = typeof filterOverrideOrSilent === "boolean" ? filterOverrideOrSilent : (isSilentParam ?? false);

      if (!userId) {
        setNotifications([]);
        setUnreadCount(0);
        setIsLoading(false);
        notificationsRef.current = [];
        unreadCountRef.current = 0;
        return;
      }

      // Concurrency guard: avoid duplicate in-flight requests
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;

      // Only show initial skeleton if we have zero notifications loaded in memory
      if (!isSilent && notificationsRef.current.length === 0) {
        setIsLoading(true);
      }

      try {
        const data = await notificationService.getNotifications("all");
        const newNotifications = data.notifications || [];
        const newUnreadCount = data.unread_count ?? newNotifications.filter((n) => !n.is_read).length;

        // Detect if brand-new unread notifications arrived while the user is active
        if (!isInitialLoadRef.current) {
          const prevIds = new Set(notificationsRef.current.map((n) => n.id));
          const brandNewItems = newNotifications.filter((n) => !prevIds.has(n.id) && !n.is_read);

          if (brandNewItems.length > 0) {
            const newest = brandNewItems[0];
            setIncomingToast(newest);

            // Automatically trigger instant data refreshes across all open views without page reload
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("myvello:live_data_update", { detail: newest }));
              window.dispatchEvent(new CustomEvent("myvello:refresh_workspaces"));

              const titleLower = (newest.title || "").toLowerCase();
              if (
                newest.type === "family" ||
                titleLower.includes("family") ||
                titleLower.includes("workspace") ||
                titleLower.includes("member") ||
                titleLower.includes("joined") ||
                titleLower.includes("invitation")
              ) {
                window.dispatchEvent(new CustomEvent("myvello:refresh_family"));
              }

              if (
                newest.type === "success" ||
                titleLower.includes("payment") ||
                titleLower.includes("reconciled") ||
                newest.emi_id
              ) {
                window.dispatchEvent(new CustomEvent("myvello:refresh_emis"));
                window.dispatchEvent(new CustomEvent("myvello:refresh_payments"));
                window.dispatchEvent(new CustomEvent("myvello:refresh_family"));
              }
            }
          }
        }

        isInitialLoadRef.current = false;
        prevUnreadCountRef.current = newUnreadCount;

        // Deep equality check: only update React state if items or unread count actually changed
        const unchanged =
          newUnreadCount === unreadCountRef.current &&
          areNotificationsEqual(notificationsRef.current, newNotifications);

        if (!unchanged) {
          setNotifications(newNotifications);
          setUnreadCount(newUnreadCount);
          notificationsRef.current = newNotifications;
          unreadCountRef.current = newUnreadCount;
        }
        lastFetchAtRef.current = Date.now();
      } catch (err) {
        if (isSilent) {
          console.warn("Failed to refresh notifications:", err);
        } else {
          console.error("Failed to load notifications:", err);
        }
      } finally {
        isFetchingRef.current = false;
        setIsLoading(false);
      }
    },
    [userId]
  );

  // Initial fetch on mount / user change
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Automatic background push subscription synchronization for active user
  useEffect(() => {
    if (!userId || typeof window === "undefined") {
      syncedPushUserIdRef.current = null;
      return;
    }
    if (syncedPushUserIdRef.current === userId) return;
    syncedPushUserIdRef.current = userId;

    if ("Notification" in window && Notification.permission === "granted") {
      import("@/lib/pushNotifications").then(({ getExistingSubscription, syncPushSubscriptionToBackend, subscribeToPush }) => {
        getExistingSubscription().then(async (sub) => {
          if (sub) {
            await syncPushSubscriptionToBackend(sub);
          } else {
            await subscribeToPush().catch(() => {});
          }
        }).catch(() => {});
      });
    }
  }, [userId]);

  // Live real-time background sync & throttled window focus revalidation
  useEffect(() => {
    if (!userId) return;

    let timer: NodeJS.Timeout;

    // Passive heartbeat (relaxed from aggressive polling to 30s-60s)
    const tick = async () => {
      if (!document.hidden) {
        await fetchNotifications(true);
      }
      timer = setTimeout(tick, document.hidden ? 60000 : 30000);
    };

    timer = setTimeout(tick, 30000);

    const handleFocus = () => {
      if (document.hidden || Date.now() - lastFetchAtRef.current < 15_000) return;
      fetchNotifications(true);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && Date.now() - lastFetchAtRef.current >= 15_000) {
        fetchNotifications(true);
      }
    };

    const handleEventDrivenRefresh = () => {
      fetchNotifications(true);
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("myvello:refresh_notifications", handleEventDrivenRefresh);
    window.addEventListener("myvello:live_data_update", handleEventDrivenRefresh);
    window.addEventListener("myvello:refresh_emis", handleEventDrivenRefresh);
    window.addEventListener("myvello:refresh_payments", handleEventDrivenRefresh);
    window.addEventListener("myvello:refresh_family", handleEventDrivenRefresh);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("myvello:refresh_notifications", handleEventDrivenRefresh);
      window.removeEventListener("myvello:live_data_update", handleEventDrivenRefresh);
      window.removeEventListener("myvello:refresh_emis", handleEventDrivenRefresh);
      window.removeEventListener("myvello:refresh_payments", handleEventDrivenRefresh);
      window.removeEventListener("myvello:refresh_family", handleEventDrivenRefresh);
    };
  }, [userId, fetchNotifications]);

  // Multi-tab real-time synchronization
  useEffect(() => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) return;

    const channel = new BroadcastChannel("myvello_notifications");
    channel.onmessage = () => {
      fetchNotifications(true);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("myvello:refresh_family"));
        window.dispatchEvent(new CustomEvent("myvello:refresh_workspaces"));
        window.dispatchEvent(new CustomEvent("myvello:refresh_emis"));
        window.dispatchEvent(new CustomEvent("myvello:refresh_payments"));
      }
    };

    return () => {
      channel.close();
    };
  }, [fetchNotifications]);

  const dismissIncomingToast = useCallback(() => {
    setIncomingToast(null);
  }, []);

  const markAsRead = async (id: number) => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    unreadCountRef.current = Math.max(0, unreadCountRef.current - 1);
    prevUnreadCountRef.current = Math.max(0, prevUnreadCountRef.current - 1);

    try {
      await notificationService.markAsRead(id);
      broadcastSync("MARK_READ");
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
      await fetchNotifications(true);
    }
  };

  const markAllAsRead = async () => {
    // Optimistic update
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    unreadCountRef.current = 0;
    prevUnreadCountRef.current = 0;

    try {
      await notificationService.markAllAsRead();
      broadcastSync("MARK_ALL_READ");
    } catch (err) {
      console.error("Failed to mark all as read:", err);
      await fetchNotifications(true);
    }
  };

  const deleteNotification = async (id: number) => {
    const target = notificationsRef.current.find((n) => n.id === id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (target && !target.is_read) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
      unreadCountRef.current = Math.max(0, unreadCountRef.current - 1);
      prevUnreadCountRef.current = Math.max(0, prevUnreadCountRef.current - 1);
    }

    try {
      await notificationService.deleteNotification(id);
      broadcastSync("DELETE");
    } catch (err) {
      console.error("Failed to delete notification:", err);
      await fetchNotifications(true);
    }
  };

  const clearRead = async () => {
    setNotifications((prev) => prev.filter((n) => !n.is_read));

    try {
      await notificationService.clearRead();
      broadcastSync("CLEAR_READ");
    } catch (err) {
      console.error("Failed to clear read notifications:", err);
      await fetchNotifications(true);
    }
  };

  const handleSetFilter = (newFilter: NotificationFilter) => {
    setFilter(newFilter);
  };

  const handleToastClick = async () => {
    if (!incomingToast) return;
    const toast = incomingToast;
    setIncomingToast(null);
    if (!toast.is_read) {
      await markAsRead(toast.id);
    }
    if (toast.action_url) {
      navigateFromNotificationAction(toast.action_url, router);
    } else {
      router.push("/notifications");
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        filter,
        setFilter: handleSetFilter,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearRead,
      }}
    >
      {children}

      {/* Instant Floating Live Notification Popup Banner (Desktop & Mobile unified, window-themed) */}
      {incomingToast && (
        <IncomingNotificationBanner
          key={incomingToast.id}
          item={incomingToast}
          isVioletWindow={isVioletWindow}
          isAmberWindow={isAmberWindow}
          onClick={handleToastClick}
          onDismiss={dismissIncomingToast}
        />
      )}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
}
