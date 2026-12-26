"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/modules/authentication/AuthContext";

const BACK_HINT_STORAGE_PREFIX = "myvello_back_hint:";
const DOUBLE_TAP_LOCK_MS = 380;

const AUTH_AND_TRANSIENT_PREFIXES = [
  "/auth/callback",
  "/verify-email",
  "/login",
  "/register",
  "/forgot-password",
];

function stripQueryAndHash(url: string): string {
  return url.split(/[?#]/)[0] || "/";
}

function normalizeUrl(raw: string): string {
  if (!raw) return "/";
  const hashIdx = raw.indexOf("#");
  return hashIdx >= 0 ? raw.slice(0, hashIdx) || "/" : raw;
}

function getCurrentBrowserUrl(): string {
  if (typeof window === "undefined") return "/";
  return normalizeUrl(`${window.location.pathname}${window.location.search}`);
}

export function isSafeInternalPath(path: string | null | undefined): path is string {
  if (!path) return false;
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  if (path.startsWith("/\\") || /^\/[a-zA-Z]+:/.test(path)) return false;
  return true;
}

export function isTransientFormOrAuthRoute(urlOrPath: string): boolean {
  const path = stripQueryAndHash(urlOrPath);
  if (AUTH_AND_TRANSIENT_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) {
    return true;
  }
  if (
    path === "/emis/new" ||
    path === "/vehicles/new" ||
    path === "/subscriptions/new" ||
    path === "/documents/new" ||
    path === "/family/new"
  ) {
    return true;
  }
  if (/^\/(emis|vehicles|subscriptions|documents|family)\/[^/]+\/edit$/.test(path)) return true;
  return false;
}

function isAuthRoute(urlOrPath: string): boolean {
  const path = stripQueryAndHash(urlOrPath);
  return AUTH_AND_TRANSIENT_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

/**
 * Deterministic logical parent fallback when no safe in-app browser back step exists
 * (e.g., cold deep link, WhatsApp invite, bookmark, or page reload).
 */
export function getLogicalParentRoute(
  pathname: string,
  options?: { isAuthenticated?: boolean; isStandalone?: boolean }
): string {
  const path = stripQueryAndHash(pathname);

  if (path === "/emis/new") return "/emis";
  const editEmiMatch = path.match(/^\/emis\/([^/]+)\/edit$/);
  if (editEmiMatch) return `/emis/${editEmiMatch[1]}`;
  if (/^\/emis\/[^/]+$/.test(path)) return "/emis";

  if (path === "/vehicles/new") return "/vehicles";
  const editVehicleMatch = path.match(/^\/vehicles\/([^/]+)\/edit$/);
  if (editVehicleMatch) return `/vehicles/${editVehicleMatch[1]}`;
  if (/^\/vehicles\/[^/]+$/.test(path)) return "/vehicles";

  if (path === "/subscriptions/new") return "/subscriptions";
  const editSubMatch = path.match(/^\/subscriptions\/([^/]+)\/edit$/);
  if (editSubMatch) return `/subscriptions/${editSubMatch[1]}`;
  if (/^\/subscriptions\/[^/]+$/.test(path)) return "/subscriptions";

  if (path === "/documents/new") return "/documents";
  const editDocMatch = path.match(/^\/documents\/([^/]+)\/edit$/);
  if (editDocMatch) return `/documents/${editDocMatch[1]}`;
  if (/^\/documents\/[^/]+$/.test(path)) return "/documents";

  if (path === "/account/billing") return "/account";

  if (path === "/family/new") return "/family";
  if (/^\/family\/[^/]+$/.test(path)) return "/family";
  if (path === "/family") return "/dashboard";

  if (
    path === "/notifications" ||
    path === "/payment-history" ||
    path === "/settings" ||
    path === "/account" ||
    path === "/subscriptions" ||
    path === "/documents" ||
    path === "/vehicles" ||
    path === "/dashboard"
  ) {
    return "/dashboard";
  }

  if (path === "/install") {
    return options?.isAuthenticated ? "/emis" : "/";
  }
  if (path === "/forgot-password") return "/login";
  if (path === "/register") return options?.isStandalone ? "/login" : "/";
  if (path === "/login" || path === "/verify-email") return "/";

  return "/emis";
}

function writeBackHint(targetPath: string, referrerUrl: string): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(`${BACK_HINT_STORAGE_PREFIX}${targetPath}`, referrerUrl);
  } catch {
    // ignore private mode storage quota errors
  }
}

function readBackHint(targetPath: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = sessionStorage.getItem(`${BACK_HINT_STORAGE_PREFIX}${targetPath}`);
    return isSafeInternalPath(val) ? val : null;
  } catch {
    return null;
  }
}

type HistoryEventType = "push" | "replace" | "pop";
type HistorySubscriber = (type: HistoryEventType, url: string) => void;

const historySubscribers = new Set<HistorySubscriber>();
let isGlobalHistoryHooked = false;

function ensureGlobalHistoryHook(): void {
  if (typeof window === "undefined" || isGlobalHistoryHooked) return;
  isGlobalHistoryHooked = true;

  const origPushState = window.history.pushState.bind(window.history);
  const origReplaceState = window.history.replaceState.bind(window.history);

  window.history.pushState = function (
    data: unknown,
    unused: string,
    url?: string | URL | null
  ) {
    origPushState(data, unused, url);
    const current = getCurrentBrowserUrl();
    historySubscribers.forEach((fn) => fn("push", current));
  };

  window.history.replaceState = function (
    data: unknown,
    unused: string,
    url?: string | URL | null
  ) {
    origReplaceState(data, unused, url);
    const current = getCurrentBrowserUrl();
    historySubscribers.forEach((fn) => fn("replace", current));
  };

  window.addEventListener("popstate", () => {
    const current = getCurrentBrowserUrl();
    historySubscribers.forEach((fn) => fn("pop", current));
  });
}

export interface GoBackOptions {
  /** Fallback route used when there is no safe in-app previous entry. */
  fallback?: string;
  /** Explicit returnTo query param if provided cleanly by the caller. */
  returnTo?: string | null;
  /** Force standalone-app aware fallback on auth pages. */
  isStandalone?: boolean;
}

interface NavigationContextValue {
  goBack: (options?: GoBackOptions) => void;
}

const NavigationContext = createContext<NavigationContextValue | undefined>(undefined);

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const { isAuthenticated } = useAuth();

  const entriesRef = useRef<string[]>([]);
  const cursorRef = useRef<number>(0);
  const lastBackAtRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    ensureGlobalHistoryHook();

    if (entriesRef.current.length === 0) {
      entriesRef.current = [getCurrentBrowserUrl()];
      cursorRef.current = 0;
    }

    const handleHistoryChange: HistorySubscriber = (type, nextUrl) => {
      const entries = entriesRef.current;
      const cursor = cursorRef.current;
      const currentUrl = entries[cursor];

      if (type === "push") {
        if (nextUrl === currentUrl) return;
        const nextPath = stripQueryAndHash(nextUrl);
        const currentPath = currentUrl ? stripQueryAndHash(currentUrl) : "";

        if (
          currentUrl &&
          currentPath !== nextPath &&
          !isTransientFormOrAuthRoute(currentUrl)
        ) {
          writeBackHint(nextPath, currentUrl);
        }

        const nextStack = entries.slice(0, cursor + 1);
        nextStack.push(nextUrl);
        if (nextStack.length > 40) {
          nextStack.shift();
        }
        entriesRef.current = nextStack;
        cursorRef.current = nextStack.length - 1;
        return;
      }

      if (type === "replace") {
        if (entries.length === 0) {
          entriesRef.current = [nextUrl];
          cursorRef.current = 0;
        } else {
          entries[cursor] = nextUrl;
        }
        return;
      }

      // popstate: synchronize cursor back/forward within tracked session stack
      const nextPath = stripQueryAndHash(nextUrl);
      let matchedIdx = -1;
      for (let i = cursor - 1; i >= 0; i--) {
        if (entries[i] === nextUrl || stripQueryAndHash(entries[i]) === nextPath) {
          matchedIdx = i;
          break;
        }
      }
      if (matchedIdx >= 0) {
        cursorRef.current = matchedIdx;
        return;
      }
      for (let i = cursor + 1; i < entries.length; i++) {
        if (entries[i] === nextUrl || stripQueryAndHash(entries[i]) === nextPath) {
          cursorRef.current = i;
          return;
        }
      }

      entriesRef.current = [nextUrl];
      cursorRef.current = 0;
    };

    historySubscribers.add(handleHistoryChange);
    return () => {
      historySubscribers.delete(handleHistoryChange);
    };
  }, []);

  // Fallback sync when Next App Router transitions without explicit pushState payload
  useEffect(() => {
    if (typeof window === "undefined") return;
    const currentUrl = getCurrentBrowserUrl();
    const entries = entriesRef.current;
    if (entries.length === 0) {
      entriesRef.current = [currentUrl];
      cursorRef.current = 0;
    }
  }, [pathname]);

  const goBack = useCallback(
    (options?: GoBackOptions) => {
      const now = Date.now();
      if (now - lastBackAtRef.current < DOUBLE_TAP_LOCK_MS) {
        return;
      }
      lastBackAtRef.current = now;

      const currentUrl = getCurrentBrowserUrl();
      const currentPath = stripQueryAndHash(currentUrl);
      const entries = entriesRef.current;
      const cursor = cursorRef.current;

      const explicitReturn =
        isSafeInternalPath(options?.returnTo) &&
        stripQueryAndHash(options.returnTo) !== currentPath
          ? options.returnTo
          : null;

      const hintedParent = readBackHint(currentPath);
      const validHintedParent =
        hintedParent &&
        stripQueryAndHash(hintedParent) !== currentPath &&
        !isTransientFormOrAuthRoute(hintedParent)
          ? hintedParent
          : null;

      const logicalParent =
        explicitReturn ||
        (isSafeInternalPath(options?.fallback) ? options.fallback : null) ||
        getLogicalParentRoute(currentPath, {
          isAuthenticated,
          isStandalone: options?.isStandalone,
        });

      const currentIsAuth = isAuthRoute(currentPath);

      if (cursor > 0 && entries[cursor - 1]) {
        const prevUrl = entries[cursor - 1];
        const prevPath = stripQueryAndHash(prevUrl);

        // If explicit returnTo was provided, only pop browser history when prevUrl actually matches it
        if (explicitReturn) {
          if (prevPath === stripQueryAndHash(explicitReturn)) {
            router.back();
            return;
          }
          router.replace(explicitReturn);
          return;
        }

        // Pop cleanly via browser history ONLY if previous entry stays inside app,
        // differs from current path, and isn't a stale form/auth route when browsing dashboard.
        const isLoopToSamePath = prevPath === currentPath;
        const isInvalidDashboardBack =
          !currentIsAuth && isTransientFormOrAuthRoute(prevUrl);
        const isAuthLoopToDashboard =
          currentIsAuth && !isAuthRoute(prevUrl) && prevPath !== "/";

        if (!isLoopToSamePath && !isInvalidDashboardBack && !isAuthLoopToDashboard) {
          router.back();
          return;
        }

        // Look further back for a safe in-app entry and unwind cleanly
        for (let i = cursor - 2; i >= 0; i--) {
          const candidate = entries[i];
          const candidatePath = stripQueryAndHash(candidate);
          if (
            candidatePath !== currentPath &&
            !(!currentIsAuth && isTransientFormOrAuthRoute(candidate)) &&
            !(currentIsAuth && !isAuthRoute(candidate) && candidatePath !== "/")
          ) {
            window.history.go(i - cursor);
            return;
          }
        }
      }

      // Cold deep-link / page refresh / no safe browser history step:
      // replace cleanly so parent screen never keeps dead child entry right behind it.
      const target = explicitReturn || validHintedParent || logicalParent;
      router.replace(target);
    },
    [router, isAuthenticated]
  );

  return (
    <NavigationContext.Provider value={{ goBack }}>
      {children}
    </NavigationContext.Provider>
  );
}

export function useAppNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationContext);
  const router = useRouter();
  const pathname = usePathname() || "/";

  if (ctx) {
    return ctx;
  }

  return {
    goBack: (options?: GoBackOptions) => {
      const target =
        (isSafeInternalPath(options?.returnTo) ? options.returnTo : null) ||
        (isSafeInternalPath(options?.fallback) ? options.fallback : null) ||
        getLogicalParentRoute(pathname, { isStandalone: options?.isStandalone });
      router.replace(target);
    },
  };
}
