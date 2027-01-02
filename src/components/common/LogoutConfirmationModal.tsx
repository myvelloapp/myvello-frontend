"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { LogOut as LogOutOutline } from "lucide-react";
import { X } from "@/components/icons/SolarIcons";
import { useAuth } from "@/modules/authentication/AuthContext";

interface LogoutConfirmationModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  onConfirm?: () => Promise<void> | void;
}

const emptySubscribe = () => () => {};

/**
 * Standardized MyVello Logout Confirmation Bottom Sheet (Mobile) / Centered Dialog (Desktop).
 * Exact structural twin of "Mark EMI #1 Unpaid?" & DeleteConfirmationModal, keeping
 * rose danger accents and warm Obsidian backdrop.
 */
export function LogoutConfirmationModal({
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  onConfirm,
}: LogoutConfirmationModalProps = {}) {
  const router = useRouter();
  const { logout } = useAuth();
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : uncontrolledIsOpen;

  const handleClose = useCallback(() => {
    if (isLoggingOut) return;
    if (isControlled && controlledOnClose) {
      controlledOnClose();
    } else {
      setUncontrolledIsOpen(false);
    }
  }, [isControlled, controlledOnClose, isLoggingOut]);

  useEffect(() => {
    if (isControlled) return;

    const handleOpen = () => setUncontrolledIsOpen(true);
    window.addEventListener("myvello:open_logout_modal", handleOpen);
    return () => {
      window.removeEventListener("myvello:open_logout_modal", handleOpen);
    };
  }, [isControlled]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoggingOut) {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoggingOut, handleClose]);

  if (!isOpen || !mounted) return null;

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      if (onConfirm) {
        await onConfirm();
      } else {
        await logout();
        router.push("/login");
      }
    } catch {
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
      handleClose();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A0908]/60 backdrop-blur-xs animate-popup-backdrop select-none"
      onClick={() => !isLoggingOut && handleClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-[440px] bg-[#FFF5F6] rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border border-rose-200/75 overflow-hidden flex flex-col animate-sheet-up sm:animate-popup-enter"
      >
        {/* Header: Drag handle + Bold Title/Subtitle + Floating White Close Squircle */}
        <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-3.5 shrink-0">
          <div className="w-10 h-1 bg-rose-950/15 rounded-full mx-auto mb-3 sm:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                id="logout-modal-title"
                className="text-[20px] sm:text-[22px] font-black text-[#4A0D1D] tracking-tight leading-tight"
              >
                Sign Out?
              </h3>
              <p className="text-xs font-medium text-[#7E525E] mt-0.5 leading-snug">
                End your active session on this device
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              disabled={isLoggingOut}
              aria-label="Close"
              className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white text-[#4A0D1D] hover:text-rose-700 border border-white/80 shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)] flex items-center justify-center cursor-pointer active:scale-95 transition-all shrink-0 disabled:opacity-50"
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* Body: Structured 2-Row White Card (matching Mark EMI Unpaid standard) */}
        <div className="px-5 sm:px-6 pb-5">
          <div className="bg-white rounded-[20px] border border-rose-200/70 divide-y divide-rose-100/80 shadow-[0_4px_20px_-8px_rgba(225,29,72,0.08)] overflow-hidden">
            <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-[12px] bg-rose-50 border border-rose-200/85 text-rose-600 flex items-center justify-center shrink-0">
                  <LogOutOutline className="w-[18px] h-[18px]" strokeWidth={1.9} />
                </div>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-black text-[#4A0D1D] leading-tight truncate">
                    MyVello Account
                  </p>
                  <p className="text-[11px] font-medium text-[#8C6E74] leading-tight mt-0.5 truncate">
                    Active on this browser
                  </p>
                </div>
              </div>

              <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200/75 text-[10px] font-extrabold text-rose-600 whitespace-nowrap shrink-0">
                Sign Out
              </span>
            </div>

            <div className="px-3.5 sm:px-4 py-3.5 text-xs text-[#5E4E52] leading-relaxed">
              Your active session on this device will be closed safely. All your records stay encrypted and ready when you sign back in.
            </div>
          </div>
        </div>

        {/* Edge-to-Edge Sticky White Bottom Action Bar */}
        <div className="px-5 sm:px-6 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/95 backdrop-blur-md border-t border-rose-100/90 shrink-0">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleClose}
              className="min-h-[48px] h-12 rounded-2xl border border-rose-200/75 bg-white hover:bg-rose-50/50 text-[#4A0D1D] text-xs sm:text-sm font-bold shadow-2xs transition-all cursor-pointer active:scale-[0.99] disabled:opacity-50"
            >
              Stay
            </button>

            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleConfirmLogout}
              className="min-h-[48px] h-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-rose-600/20 active:scale-[0.99] transition-all cursor-pointer touch-manipulation inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {isLoggingOut ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Signing Out...</span>
                </>
              ) : (
                <>
                  <LogOutOutline className="w-4 h-4 shrink-0" strokeWidth={2.1} />
                  <span>Log Out</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
