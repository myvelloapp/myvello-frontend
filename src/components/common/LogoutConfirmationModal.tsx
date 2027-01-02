"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { LogOut } from "@/components/icons/SolarIcons";
import { useAuth } from "@/modules/authentication/AuthContext";

interface LogoutConfirmationModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  onConfirm?: () => Promise<void> | void;
}

const emptySubscribe = () => () => {};

/**
 * Full-width light-red bottom-sheet dialog for signing out cleanly.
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
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
      onClick={() => !isLoggingOut && handleClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-md bg-[#FFF3F4] rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border border-rose-200/80 overflow-hidden p-5 sm:p-6 pt-3 sm:pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 animate-sheet-up sm:animate-popup-enter"
      >
        <div className="w-10 h-1 bg-rose-950/15 rounded-full mx-auto sm:hidden" />

        <div className="pt-1 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-white border border-rose-200/80 shadow-xs text-rose-600 flex items-center justify-center mx-auto">
            <LogOut className="w-5.5 h-5.5" />
          </div>

          <div className="space-y-1">
            <h3
              id="logout-modal-title"
              className="text-[17px] font-black text-rose-950 tracking-tight"
            >
              Sign Out of MyVello app?
            </h3>
            <p className="text-xs text-rose-900/65 leading-relaxed max-w-[280px] mx-auto font-medium">
              Your active session on this device will be closed safely.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleClose}
            className="min-h-[48px] h-12 rounded-2xl border border-rose-200/80 bg-white hover:bg-rose-50/40 text-slate-700 text-xs sm:text-sm font-bold shadow-2xs transition-all cursor-pointer active:scale-[0.99] disabled:opacity-50"
          >
            Stay
          </button>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleConfirmLogout}
            className="min-h-[48px] h-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-rose-600/20 active:scale-[0.99] transition-all cursor-pointer touch-manipulation inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {isLoggingOut ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Signing Out...</span>
              </>
            ) : (
              <>
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
