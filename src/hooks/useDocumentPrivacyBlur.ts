"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/modules/authentication/AuthContext";

const EVENT_NAME = "myvello:doc_privacy_blur_changed";

function getStorageKey(userId?: number | string | null): string {
  return `myvello_doc_privacy_blur:${userId ?? "default"}`;
}

/**
 * Shared privacy blur/lock state for Document Vault previews.
 * Syncs across /documents, /dashboard (cards, hero carousel, unified calendar),
 * and multiple browser tabs via localStorage + custom event.
 */
export function useDocumentPrivacyBlur() {
  const { user } = useAuth();
  const storageKey = getStorageKey(user?.id);
  const [isBlurred, setIsBlurred] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncFromStorage = () => {
      try {
        const saved = localStorage.getItem(storageKey);
        setIsBlurred(saved === "1");
      } catch {
        setIsBlurred(false);
      }
    };

    syncFromStorage();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === storageKey) {
        setIsBlurred(e.newValue === "1");
      }
    };
    const handleCustom = () => syncFromStorage();

    window.addEventListener("storage", handleStorage);
    window.addEventListener(EVENT_NAME, handleCustom);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(EVENT_NAME, handleCustom);
    };
  }, [storageKey]);

  const toggle = useCallback(() => {
    setIsBlurred((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(storageKey, next ? "1" : "0");
          window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { blurred: next } }));
        } catch {
          // Ignore storage access errors
        }
      }
      return next;
    });
  }, [storageKey]);

  return { isBlurred, setIsBlurred, toggle };
}
