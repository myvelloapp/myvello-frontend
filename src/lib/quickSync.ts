/**
 * Unified Quick-Sync Cache & Coalesced Event Bus for MyVello.
 *
 * Goals:
 * 1. Instant 0ms revisits via stale-while-revalidate in-memory cache (scoped per user).
 * 2. Zero duplicate API storms via in-flight request deduplication & event coalescing.
 * 3. Targeted cross-tab updates via typed BroadcastChannel messages (never spam all APIs).
 * 4. Throttled focus/visibility revalidation so switching tabs stays snappy without stampedes.
 */

export type QuickSyncChannel =
  | "emis"
  | "subscriptions"
  | "documents"
  | "vehicles"
  | "family"
  | "workspaces"
  | "payments"
  | "notifications"
  | "profile"
  | "quota"
  | "calendar"
  | "subscription_calendar"
  | "discoveries";

const CHANNEL_EVENT_MAP: Record<QuickSyncChannel, string> = {
  emis: "myvello:refresh_emis",
  subscriptions: "myvello:refresh_subscriptions",
  documents: "myvello:refresh_documents",
  vehicles: "myvello:refresh_vehicles",
  family: "myvello:refresh_family",
  workspaces: "myvello:refresh_workspaces",
  payments: "myvello:refresh_payments",
  notifications: "myvello:refresh_notifications",
  profile: "myvello:refresh_profile",
  quota: "myvello:quota_changed",
  calendar: "myvello:refresh_calendar",
  subscription_calendar: "myvello:refresh_subscription_calendar",
  discoveries: "myvello:smart-discoveries-updated",
};

interface CacheEntry<T = unknown> {
  data: T;
  updatedAt: number;
}

const memoryCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();
const lastEmitAt = new Map<QuickSyncChannel, number>();
const clearListeners = new Set<() => void>();

const DEFAULT_COALESCE_MS = 180;
export const DEFAULT_FOCUS_MIN_GAP_MS = 20_000;
export const DEFAULT_STALE_MS = 30_000;

let activeUserId: string | number | null = null;
let sharedBroadcastChannel: BroadcastChannel | null = null;

function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) return null;
  if (!sharedBroadcastChannel) {
    try {
      sharedBroadcastChannel = new BroadcastChannel("myvello_sync_v2");
    } catch {
      return null;
    }
  }
  return sharedBroadcastChannel;
}

/**
 * Scope the in-memory quick cache to the currently authenticated user.
 * Automatically clears cached entries when switching users or logging out.
 */
export function setQuickCacheUser(userId: string | number | null): void {
  const normalized = userId === null || userId === undefined ? null : String(userId);
  if (activeUserId !== null && activeUserId !== normalized) {
    clearAllQuickCaches();
  }
  activeUserId = normalized;
}

export function onClearQuickCaches(listener: () => void): () => void {
  clearListeners.add(listener);
  return () => {
    clearListeners.delete(listener);
  };
}

export function getQuickCache<T>(key: string): T | undefined {
  const entry = memoryCache.get(key);
  return entry ? (entry.data as T) : undefined;
}

export function getQuickCacheMeta<T>(key: string): { data: T; updatedAt: number; isStale: boolean } | undefined {
  const entry = memoryCache.get(key);
  if (!entry) return undefined;
  return {
    data: entry.data as T,
    updatedAt: entry.updatedAt,
    isStale: Date.now() - entry.updatedAt > DEFAULT_STALE_MS,
  };
}

export function isQuickCacheFresh(key: string, maxAgeMs = DEFAULT_STALE_MS): boolean {
  const entry = memoryCache.get(key);
  if (!entry) return false;
  return Date.now() - entry.updatedAt < maxAgeMs;
}

export function setQuickCache<T>(key: string, data: T): void {
  memoryCache.set(key, {
    data,
    updatedAt: Date.now(),
  });
}

export function deleteQuickCache(key: string): void {
  memoryCache.delete(key);
}

export function invalidateQuickCachePrefix(prefix: string): void {
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
}

export function clearAllQuickCaches(): void {
  memoryCache.clear();
  inFlightRequests.clear();
  lastEmitAt.clear();
  for (const fn of clearListeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

/**
 * Deduplicate concurrent identical async calls into a single shared Promise.
 */
export function dedupeRequest<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing as Promise<T>;
  }
  const promise = fetcher().finally(() => {
    if (inFlightRequests.get(key) === promise) {
      inFlightRequests.delete(key);
    }
  });
  inFlightRequests.set(key, promise);
  return promise;
}

/**
 * Returns true if enough time has passed since the last fetch to justify a focus revalidation.
 */
export function shouldRefetchOnFocus(lastFetchAt: number, minGapMs = DEFAULT_FOCUS_MIN_GAP_MS): boolean {
  if (typeof document !== "undefined" && document.hidden) return false;
  return Date.now() - lastFetchAt >= minGapMs;
}

/**
 * Emit one or more targeted module sync events with short coalescing so mutations
 * never trigger duplicate back-to-back refetch storms.
 */
export function emitQuickSync(
  channels: QuickSyncChannel | QuickSyncChannel[],
  options?: {
    broadcast?: boolean;
    force?: boolean;
    coalesceMs?: number;
    invalidatePrefixes?: string[];
  }
): void {
  const list = Array.isArray(channels) ? channels : [channels];
  const now = Date.now();
  const coalesceMs = options?.coalesceMs ?? DEFAULT_COALESCE_MS;

  if (options?.invalidatePrefixes) {
    for (const prefix of options.invalidatePrefixes) {
      invalidateQuickCachePrefix(prefix);
    }
  }

  if (typeof window === "undefined") return;

  const emitted: QuickSyncChannel[] = [];
  for (const ch of list) {
    const prev = lastEmitAt.get(ch) ?? 0;
    if (!options?.force && now - prev < coalesceMs) {
      continue;
    }
    lastEmitAt.set(ch, now);
    emitted.push(ch);

    const eventName = CHANNEL_EVENT_MAP[ch];
    if (eventName) {
      window.dispatchEvent(new CustomEvent(eventName, { detail: { channel: ch, timestamp: now } }));
    }
  }

  if (options?.broadcast && emitted.length > 0) {
    try {
      const bc = getBroadcastChannel();
      bc?.postMessage({ channels: emitted, timestamp: now });
    } catch {
      // ignore broadcast errors
    }
  }
}

/**
 * Subscribe to targeted cross-tab quick sync messages from other open tabs.
 */
export function subscribeQuickSyncBroadcast(
  handler: (channels: QuickSyncChannel[]) => void
): () => void {
  const bc = getBroadcastChannel();
  if (!bc) return () => {};

  const onMessage = (event: MessageEvent) => {
    const channels = event.data?.channels;
    if (Array.isArray(channels) && channels.length > 0) {
      handler(channels as QuickSyncChannel[]);
    }
  };
  bc.addEventListener("message", onMessage);
  return () => {
    bc.removeEventListener("message", onMessage);
  };
}

/**
 * Lightweight localStorage snapshot helper for instant cold-boot hydration
 * (e.g., workspace list, notification list) strictly scoped per userId.
 */
export function readLocalSnapshot<T>(namespace: string, userId: string | number | null): T | null {
  if (typeof window === "undefined" || !userId) return null;
  try {
    const raw = localStorage.getItem(`myvello_snap:${namespace}:${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v: number; t: number; d: T };
    if (parsed?.v !== 1) return null;
    // Drop snapshots older than 24 hours
    if (Date.now() - (parsed.t || 0) > 86_400_000) return null;
    return parsed.d ?? null;
  } catch {
    return null;
  }
}

export function writeLocalSnapshot<T>(namespace: string, userId: string | number | null, data: T): void {
  if (typeof window === "undefined" || !userId) return;
  try {
    localStorage.setItem(
      `myvello_snap:${namespace}:${userId}`,
      JSON.stringify({ v: 1, t: Date.now(), d: data })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function clearLocalSnapshot(namespace: string, userId?: string | number | null): void {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      localStorage.removeItem(`myvello_snap:${namespace}:${userId}`);
    } else {
      const prefix = `myvello_snap:${namespace}:`;
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix)) {
          localStorage.removeItem(k);
        }
      }
    }
  } catch {
    // ignore
  }
}

/**
 * Convenience listener hook helper for vanilla effects: attaches listeners for
 * one or more QuickSync channels and returns a cleanup function.
 */
export function listenQuickSync(
  channels: QuickSyncChannel[],
  handler: (channel: QuickSyncChannel) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const bindings: Array<[string, EventListener]> = channels.map((ch) => {
    const eventName = CHANNEL_EVENT_MAP[ch];
    const fn: EventListener = () => handler(ch);
    window.addEventListener(eventName, fn);
    return [eventName, fn];
  });
  return () => {
    for (const [name, fn] of bindings) {
      window.removeEventListener(name, fn);
    }
  };
}
