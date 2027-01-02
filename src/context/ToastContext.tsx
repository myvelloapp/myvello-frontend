"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { AlertCircle, Check, Info, X } from "lucide-react";
import { isWindowSubscriptionTheme, useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextType {
  showToast: (message?: string, variant?: ToastVariant) => void;
  dismissToast: (id: number) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const ERROR_PATTERN =
  /^(failed|unable|could not|invalid|cannot|error|no payment records)/i;

const VARIANT_STYLES: Record<
  ToastVariant,
  { container: string; iconWrap: string; text: string }
> = {
  success: {
    container: "border-emerald-200/90 shadow-[0_14px_38px_-8px_rgba(2,54,27,0.18)]",
    iconWrap: "bg-[#E7F8EE] border-[#BDEBD0] text-[#0B8F3B]",
    text: "text-[#02361B]",
  },
  error: {
    container: "border-rose-200/90 shadow-[0_14px_38px_-8px_rgba(190,18,60,0.14)]",
    iconWrap: "bg-rose-50 border-rose-200 text-rose-600",
    text: "text-rose-950",
  },
  info: {
    container: "border-sky-200/90 shadow-[0_14px_38px_-8px_rgba(2,132,199,0.14)]",
    iconWrap: "bg-sky-50 border-sky-200 text-sky-600",
    text: "text-slate-800",
  },
};

const VIOLET_SUCCESS_STYLE = {
  container: "border-violet-200/90 shadow-[0_14px_38px_-8px_rgba(46,16,101,0.18)]",
  iconWrap: "bg-[#EFE7FE] border-[#DBC9FA] text-[#6D28D9]",
  text: "text-[#1E1042]",
};

const AMBER_SUCCESS_STYLE = {
  container: "border-amber-200/90 shadow-[0_14px_38px_-8px_rgba(120,53,15,0.18)]",
  iconWrap: "bg-[#FFF3EB] border-orange-200/90 text-[#EA580C]",
  text: "text-[#451A03]",
};

const MAROON_SUCCESS_STYLE = {
  container: "border-[#F7E5E9] shadow-[0_14px_38px_-8px_rgba(74,13,29,0.18)]",
  iconWrap: "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]",
  text: "text-[#4A0D1D]",
};

const OBSIDIAN_SUCCESS_STYLE = {
  container: "border-[#EAE3D7] shadow-[0_14px_38px_-8px_rgba(20,18,16,0.18)]",
  iconWrap: "bg-[#F4F1EB] border-[#D8D1C4]/75 text-[#92400E]",
  text: "text-[#141210]",
};

function resolveVariant(message: string, explicit?: ToastVariant): ToastVariant {
  if (explicit) return explicit;
  return ERROR_PATTERN.test(message.trim()) ? "error" : "success";
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  const isVioletWindow = isWindowSubscriptionTheme(isSubscriptionTheme, pathname);
  const isAmberWindow =
    isDocumentTheme || Boolean(pathname && pathname.startsWith("/documents"));
  const isMaroonWindow =
    isVehicleTheme || Boolean(pathname && pathname.startsWith("/vehicles"));
  const isObsidianWindow = isDashboardTheme && !isVioletWindow && !isAmberWindow && !isMaroonWindow;
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message?: string, explicitVariant?: ToastVariant) => {
      const trimmed = message?.trim();
      if (!trimmed) return;

      const id = nextIdRef.current++;
      const variant = resolveVariant(trimmed, explicitVariant);

      setToasts((prev) => {
        // Deduplicate back-to-back identical toasts & cap stack at 3
        const filtered = prev.filter((item) => item.message !== trimmed);
        const evicted = filtered.slice(2);
        for (const old of evicted) {
          const t = timersRef.current.get(old.id);
          if (t) {
            clearTimeout(t);
            timersRef.current.delete(old.id);
          }
        }
        return [{ id, message: trimmed, variant }, ...filtered.slice(0, 2)];
      });

      const timer = setTimeout(() => {
        dismissToast(id);
      }, 3200);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="false"
          className="fixed top-[max(0.875rem,calc(0.5rem+env(safe-area-inset-top)))] inset-x-3.5 max-w-[400px] mx-auto sm:top-auto sm:bottom-6 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto sm:mx-0 sm:w-full sm:max-w-sm z-[130] flex flex-col gap-2 pointer-events-none select-none"
        >
          {toasts.map((toast) => {
            const styles =
              toast.variant === "success" && isObsidianWindow
                ? OBSIDIAN_SUCCESS_STYLE
                : toast.variant === "success" && isMaroonWindow
                ? MAROON_SUCCESS_STYLE
                : toast.variant === "success" && isAmberWindow
                ? AMBER_SUCCESS_STYLE
                : toast.variant === "success" && isVioletWindow
                ? VIOLET_SUCCESS_STYLE
                : VARIANT_STYLES[toast.variant];
            return (
              <div
                key={toast.id}
                role="status"
                className={cn(
                  "pointer-events-auto rounded-2xl bg-white/95 backdrop-blur-xl px-3.5 py-2.5 sm:px-4 sm:py-3 border flex items-center gap-3 animate-in fade-in slide-in-from-top-3 sm:slide-in-from-bottom-3 duration-200",
                  styles.container
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-xl border flex items-center justify-center shrink-0",
                    styles.iconWrap
                  )}
                >
                  {toast.variant === "error" ? (
                    <AlertCircle className="w-4 h-4 stroke-[2.4]" />
                  ) : toast.variant === "info" ? (
                    <Info className="w-4 h-4 stroke-[2.4]" />
                  ) : (
                    <Check className="w-4 h-4 stroke-[2.8]" />
                  )}
                </div>

                <p
                  className={cn(
                    "flex-1 min-w-0 text-xs sm:text-[13px] font-bold leading-snug break-words",
                    styles.text
                  )}
                >
                  {toast.message}
                </p>

                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className={cn(
                    "w-7 h-7 rounded-lg flex items-center justify-center transition-colors shrink-0 cursor-pointer active:scale-95 touch-manipulation",
                    isObsidianWindow
                      ? "text-[#8C7A63] hover:text-[#141210] hover:bg-[#F4F1EB]"
                      : isMaroonWindow
                      ? "text-[#A07A85] hover:text-[#4A0D1D] hover:bg-[#FCEEF1]"
                      : isAmberWindow
                      ? "text-[#A8896A] hover:text-[#451A03] hover:bg-amber-50"
                      : isVioletWindow
                      ? "text-[#8F84A8] hover:text-[#1E1042] hover:bg-violet-50"
                      : "text-[#7A9E8B] hover:text-[#02361B] hover:bg-emerald-50"
                  )}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
