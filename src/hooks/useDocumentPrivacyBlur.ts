"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/modules/authentication/AuthContext";
import { profileService } from "@/services/profileService";

const EVENT_NAME = "myvello:doc_privacy_blur_changed";
const LOCAL_WRITE_GRACE_MS = 3500;

let lastLocalWriteAt = 0;
let pendingWrites = 0;

function getStorageKey(userId?: number | string | null): string {
  return `myvello_doc_privacy_blur:${userId ?? "default"}`;
}

function writeLocalBlur(storageKey: string, next: boolean) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKey, next ? "1" : "0");
    // Keep cached user snapshot in sync so instant reloads show the latest value
    const rawUser = localStorage.getItem("myvello_user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed && typeof parsed === "object") {
        parsed.app_preferences = {
          ...(parsed.app_preferences && typeof parsed.app_preferences === "object"
            ? parsed.app_preferences
            : {}),
          document_privacy_blur: next,
        };
        localStorage.setItem("myvello_user", JSON.stringify(parsed));
      }
    }
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { blurred: next } }));
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Shared privacy blur/lock state for Document Vault previews.
 * - 0ms optimistic local updates via localStorage + custom event
 * - Syncs across /documents, /dashboard (cards, hero carousel, unified calendar),
 *   multiple browser tabs, and cross-device via PUT /api/profile/preferences
 */
export function useDocumentPrivacyBlur() {
  const { user } = useAuth();
  const storageKey = getStorageKey(user?.id);
  const remoteBlur = user?.app_preferences?.document_privacy_blur;
  const [isBlurred, setIsBlurred] = useState(false);
  const isBlurredRef = useRef(false);
  isBlurredRef.current = isBlurred;

  // Instant local hydration + cross-tab / same-tab listener
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncFromStorage = () => {
      try {
        const saved = localStorage.getItem(storageKey);
        const val = saved === "1";
        isBlurredRef.current = val;
        setIsBlurred(val);
      } catch {
        isBlurredRef.current = false;
        setIsBlurred(false);
      }
    };

    syncFromStorage();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === storageKey) {
        const val = e.newValue === "1";
        isBlurredRef.current = val;
        setIsBlurred(val);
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

  // Hydrate from server account preference whenever it updates (unless a local write just occurred)
  useEffect(() => {
    if (typeof remoteBlur !== "boolean") return;
    if (pendingWrites > 0 || Date.now() - lastLocalWriteAt < LOCAL_WRITE_GRACE_MS) {
      return;
    }
    if (isBlurredRef.current === remoteBlur) return;
    isBlurredRef.current = remoteBlur;
    setIsBlurred(remoteBlur);
    writeLocalBlur(storageKey, remoteBlur);
  }, [remoteBlur, storageKey]);

  const setAndSync = useCallback(
    (next: boolean) => {
      lastLocalWriteAt = Date.now();
      isBlurredRef.current = next;
      setIsBlurred(next);
      writeLocalBlur(storageKey, next);

      if (user?.id) {
        pendingWrites += 1;
        profileService
          .updatePreferences({ document_privacy_blur: next })
          .catch(() => {
            // Non-blocking background sync — local state stays responsive
          })
          .finally(() => {
            pendingWrites = Math.max(0, pendingWrites - 1);
            lastLocalWriteAt = Date.now();
          });
      }
    },
    [storageKey, user?.id]
  );

  const toggle = useCallback(() => {
    setAndSync(!isBlurredRef.current);
  }, [setAndSync]);

  return { isBlurred, setIsBlurred: setAndSync, toggle };
}
