"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import apiClient from "@/lib/api";
import { ApiResponse } from "@/types";
import { Bell, CheckCheck, Crown, Trash2, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminEventItem {
  id: string;
  type: "signup" | "payment" | "account_deleted";
  title: string;
  subtitle: string;
  href: string;
  timestamp: string | null;
}

const STORAGE_KEY = "myvello_admin_notif_seen_at";

function formatRelative(iso?: string | null): string {
  if (!iso) return "";
  const diffMins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays === 1) return "Yesterday";
  return `${diffDays}d ago`;
}

export function AdminNotificationsBell() {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [seenAt, setSeenAt] = useState<number>(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(STORAGE_KEY) || "0");
      if (Number.isFinite(saved)) setSeenAt(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  const load = useCallback(() => {
    apiClient
      .get<ApiResponse<{ events: AdminEventItem[] }>>("/admin/notifications")
      .then((res) => {
        if (Array.isArray(res.data?.data?.events)) {
          setEvents(res.data.data.events);
        }
      })
      .catch(() => {
        // Silent fail
      });
  }, []);

  useEffect(() => {
    load();
    const interval = window.setInterval(load, 60_000);
    return () => window.clearInterval(interval);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const unreadCount = useMemo(() => {
    if (!seenAt) return events.length > 0 ? Math.min(events.length, 9) : 0;
    return events.filter((ev) => ev.timestamp && new Date(ev.timestamp).getTime() > seenAt).length;
  }, [events, seenAt]);

  const markAllRead = () => {
    const now = Date.now();
    setSeenAt(now);
    try {
      localStorage.setItem(STORAGE_KEY, String(now));
    } catch {
      // ignore
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Admin notifications"
        className={cn(
          "relative w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer",
          open
            ? "bg-[#141210] text-white border-[#141210]"
            : "bg-white hover:bg-stone-50 text-[#141210] border-[#E7E5E0]"
        )}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-black flex items-center justify-center ring-2 ring-white tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[330px] sm:w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-[#E7E5E0] shadow-[0_18px_46px_-12px_rgba(20,18,16,0.24)] overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-100 bg-[#FAF8F4]/70 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-black text-[#141210]">Admin Alerts</p>
              <p className="text-[10.5px] text-stone-500 font-medium">
                Signups, Pro/Ultra payments &amp; deleted accounts
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#B45309] hover:text-[#92400E] cursor-pointer shrink-0"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark read
              </button>
            )}
          </div>

          <div className="max-h-[360px] overflow-y-auto divide-y divide-stone-100">
            {events.length === 0 ? (
              <p className="p-6 text-center text-xs text-stone-400 font-semibold">
                No activity yet.
              </p>
            ) : (
              events.map((ev) => {
                const isUnread =
                  !seenAt || (ev.timestamp ? new Date(ev.timestamp).getTime() > seenAt : false);
                const iconWrap =
                  ev.type === "payment"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : ev.type === "account_deleted"
                    ? "bg-rose-50 text-rose-600 border-rose-200"
                    : "bg-amber-50 text-[#B45309] border-amber-200";
                const Icon =
                  ev.type === "payment"
                    ? Crown
                    : ev.type === "account_deleted"
                    ? Trash2
                    : UserPlus;

                return (
                  <Link
                    key={ev.id}
                    href={ev.href}
                    onClick={() => {
                      markAllRead();
                      setOpen(false);
                    }}
                    className={cn(
                      "px-4 py-3 flex items-start gap-3 transition-colors hover:bg-[#FAF8F4]",
                      isUnread && "bg-amber-50/35"
                    )}
                  >
                    <span
                      className={cn(
                        "w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5",
                        iconWrap
                      )}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-[#141210] truncate">
                          {ev.title}
                        </p>
                        {isUnread && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#B45309] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-stone-500 truncate mt-0.5">
                        {ev.subtitle}
                      </p>
                      <p className="text-[10px] font-semibold text-stone-400 mt-1">
                        {formatRelative(ev.timestamp)}
                      </p>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
