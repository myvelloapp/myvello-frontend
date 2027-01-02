"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { usePathname } from "next/navigation";
import { familyService, FamilySummary, FamilyMemberPreview } from "@/services/familyService";
import { useAuth } from "@/modules/authentication/AuthContext";
import {
  GroupFeatureType,
  GROUP_FEATURE_ORDER,
  normalizeGroupFeatures,
  resolveFeatureFromPathname,
} from "@/lib/groupFeatures";
import {
  clearLocalSnapshot,
  onClearQuickCaches,
  readLocalSnapshot,
  shouldRefetchOnFocus,
  writeLocalSnapshot,
} from "@/lib/quickSync";

export type WorkspaceId = "all" | "personal" | number;
export type AppModuleTheme = "emi" | "subscription" | "document" | "vehicle" | "dashboard";

const MODULE_THEME_STORAGE_KEY = "myvello_active_module_theme";

const NON_DASHBOARD_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/verify-email",
  "/auth",
];

export function isWindowSubscriptionTheme(
  isSubscriptionTheme: boolean,
  pathname?: string | null
): boolean {
  if (!isSubscriptionTheme || !pathname || pathname === "/") return false;
  return !NON_DASHBOARD_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function isWindowDocumentTheme(
  isDocumentTheme: boolean,
  pathname?: string | null
): boolean {
  if (!isDocumentTheme || !pathname || pathname === "/") return false;
  return !NON_DASHBOARD_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function isWindowVehicleTheme(
  isVehicleTheme: boolean,
  pathname?: string | null
): boolean {
  if (!isVehicleTheme || !pathname || pathname === "/") return false;
  return !NON_DASHBOARD_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function resolveExplicitModuleTheme(pathname?: string | null): AppModuleTheme {
  if (!pathname) return "dashboard";
  if (pathname.startsWith("/subscriptions")) return "subscription";
  if (pathname.startsWith("/documents")) return "document";
  if (pathname.startsWith("/vehicles")) return "vehicle";
  if (pathname.startsWith("/emis")) return "emi";
  // All generic/shared pages (Dashboard, My Groups, Reminders, Settings,
  // Payment History, Plan & Billing, Account, Notifications, etc.) always
  // use the base Dashboard (Obsidian & Gold) theme.
  return "dashboard";
}

export interface WorkspaceItem {
  id: WorkspaceId;
  name: string;
  type: "all" | "personal" | "family";
  subtitle: string;
  features?: GroupFeatureType[];
  members_count?: number;
  members_preview?: FamilyMemberPreview[];
  is_owner?: boolean;
  my_role?: string;
}

interface WorkspaceContextType {
  activeFeature: GroupFeatureType | null;
  moduleTheme: AppModuleTheme;
  isSubscriptionTheme: boolean;
  isDocumentTheme: boolean;
  isVehicleTheme: boolean;
  isDashboardTheme: boolean;
  activeWorkspace: WorkspaceItem;
  workspaces: WorkspaceItem[];
  families: FamilySummary[];
  featureFamilies: FamilySummary[];
  isLoading: boolean;
  isWorkspaceReady: boolean;
  switchWorkspace: (id: WorkspaceId, featureOverride?: GroupFeatureType) => void;
  refreshWorkspaces: (isSilent?: boolean) => Promise<void>;
}

const LEGACY_STORAGE_KEY = "myvello_active_workspace_id";

function getFeatureStorageKey(feature: GroupFeatureType): string {
  return `myvello_active_workspace_${feature}`;
}

function parseSavedWorkspaceId(saved: string | null): WorkspaceId {
  if (!saved || saved === "personal" || saved === "all") {
    return "personal";
  }
  const num = Number(saved);
  return !Number.isNaN(num) && num > 0 ? num : "personal";
}

const DEFAULT_PERSONAL_WORKSPACE: WorkspaceItem = {
  id: "personal",
  name: "Personal Vault",
  type: "personal",
  subtitle: "Private Vault (Only You)",
};

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({
  children,
  initialModuleTheme,
}: {
  children: React.ReactNode;
  initialModuleTheme?: AppModuleTheme;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const activeFeature = useMemo(() => resolveFeatureFromPathname(pathname), [pathname]);

  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [persistedModuleTheme, setPersistedModuleTheme] = useState<AppModuleTheme>(() => {
    if (initialModuleTheme) return initialModuleTheme;
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(MODULE_THEME_STORAGE_KEY);
        if (
          saved === "subscription" ||
          saved === "emi" ||
          saved === "document" ||
          saved === "vehicle" ||
          saved === "dashboard"
        ) {
          return saved;
        }
      } catch {
        // Ignore storage errors
      }
    }
    return "dashboard";
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [featureSelectionMap, setFeatureSelectionMap] = useState<Record<GroupFeatureType, WorkspaceId>>({
    emi: "personal",
    subscription: "personal",
    document: "personal",
    vehicle: "personal",
  });
  const [isStorageHydrated, setIsStorageHydrated] = useState<boolean>(false);
  const inFlightRef = useRef<Promise<void> | null>(null);
  const lastFetchAtRef = useRef<number>(0);

  const refreshWorkspaces = useCallback(
    async (isSilent = false) => {
      if (!userId) {
        setFamilies([]);
        setIsLoading(false);
        return;
      }

      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      const run = (async () => {
        try {
          const list = await familyService.getFamilies();
          lastFetchAtRef.current = Date.now();
          const safeList = list || [];
          setFamilies(safeList);
          writeLocalSnapshot("families", userId, safeList);
        } catch (err) {
          if (isSilent) {
            console.warn("Failed to refresh family workspaces:", err);
          } else {
            console.error("Failed to fetch family workspaces:", err);
          }
          setFamilies((prev) => (prev.length > 0 ? prev : []));
        } finally {
          inFlightRef.current = null;
          setIsLoading(false);
        }
      })();

      inFlightRef.current = run;
      return run;
    },
    [userId]
  );

  // Instant cold-boot hydration from user-scoped snapshot before network refresh
  useEffect(() => {
    if (!userId) {
      setFamilies([]);
      setIsLoading(false);
      return;
    }
    const snap = readLocalSnapshot<FamilySummary[]>("families", userId);
    if (snap && Array.isArray(snap)) {
      setFamilies(snap);
      setIsLoading(false);
    }
    refreshWorkspaces(Boolean(snap));
  }, [userId, refreshWorkspaces]);

  // Clear snapshot on logout / account switch
  useEffect(() => {
    return onClearQuickCaches(() => {
      clearLocalSnapshot("families");
      lastFetchAtRef.current = 0;
    });
  }, []);

  // Listen for instant workspace refresh events and throttled window focus
  useEffect(() => {
    const handleRefresh = () => {
      // Short 1s coalesce guard prevents duplicate back-to-back emits from double-fetching
      if (Date.now() - lastFetchAtRef.current < 1_000) return;
      refreshWorkspaces(true);
    };
    const handleFocusRefresh = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      refreshWorkspaces(true);
    };
    window.addEventListener("myvello:refresh_workspaces", handleRefresh);
    window.addEventListener("focus", handleFocusRefresh);
    return () => {
      window.removeEventListener("myvello:refresh_workspaces", handleRefresh);
      window.removeEventListener("focus", handleFocusRefresh);
    };
  }, [refreshWorkspaces]);

  // Hydrate per-feature saved active workspace IDs from localStorage
  useEffect(() => {
    try {
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      const nextMap: Record<GroupFeatureType, WorkspaceId> = {
        emi: "personal",
        subscription: "personal",
        document: "personal",
        vehicle: "personal",
      };

      for (const feat of GROUP_FEATURE_ORDER) {
        const key = getFeatureStorageKey(feat);
        const saved = localStorage.getItem(key);
        if (saved !== null) {
          nextMap[feat] = parseSavedWorkspaceId(saved);
        } else if (feat === "emi" && legacy !== null) {
          const migrated = parseSavedWorkspaceId(legacy);
          nextMap.emi = migrated;
          localStorage.setItem(key, String(migrated));
        }
      }

      if (legacy === "all") {
        localStorage.setItem(LEGACY_STORAGE_KEY, "personal");
      }

      setFeatureSelectionMap(nextMap);

      const savedModuleTheme = localStorage.getItem(MODULE_THEME_STORAGE_KEY);
      if (
        savedModuleTheme === "subscription" ||
        savedModuleTheme === "emi" ||
        savedModuleTheme === "document" ||
        savedModuleTheme === "vehicle" ||
        savedModuleTheme === "dashboard"
      ) {
        setPersistedModuleTheme(savedModuleTheme);
      }
    } catch {
      // Ignore localStorage errors
    } finally {
      setIsStorageHydrated(true);
    }
  }, []);

  const explicitModuleTheme = useMemo(() => resolveExplicitModuleTheme(pathname), [pathname]);

  // Persist current route's module theme cleanly for SSR cookie alignment
  useEffect(() => {
    setPersistedModuleTheme(explicitModuleTheme);
    try {
      localStorage.setItem(MODULE_THEME_STORAGE_KEY, explicitModuleTheme);
      document.cookie = `myvello_module_theme=${explicitModuleTheme}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore storage errors
    }
  }, [explicitModuleTheme]);

  const moduleTheme: AppModuleTheme = explicitModuleTheme;
  const isSubscriptionTheme = moduleTheme === "subscription";
  const isDocumentTheme = moduleTheme === "document";
  const isVehicleTheme = moduleTheme === "vehicle";
  const isDashboardTheme = moduleTheme === "dashboard";

  // Groups eligible for the current page's feature scope (or all groups on neutral routes)
  const featureFamilies = useMemo<FamilySummary[]>(() => {
    if (!activeFeature) return families;
    return families.filter((f) => normalizeGroupFeatures(f.features).includes(activeFeature));
  }, [families, activeFeature]);

  // Compute available workspaces (Personal Vault + feature-matched groups)
  const workspaces = useMemo<WorkspaceItem[]>(() => {
    const list: WorkspaceItem[] = [];

    // 1. Personal Vault (Private)
    list.push({
      id: "personal",
      name: user?.name
        ? `${user.name.trim().split(" ")[0]}'s Personal`
        : "Personal Vault",
      type: "personal",
      subtitle: "Private Vault (Only You)",
      members_count: 1,
    });

    // 2. Feature-matched shared groups
    if (featureFamilies && featureFamilies.length > 0) {
      featureFamilies.forEach((f) => {
        list.push({
          id: f.id,
          name: f.name,
          type: "family",
          subtitle: `Group • ${f.members_count || 1} member${(f.members_count || 1) > 1 ? "s" : ""}`,
          features: normalizeGroupFeatures(f.features),
          members_count: f.members_count,
          members_preview: f.members_preview,
          is_owner: f.is_owner,
          my_role: f.my_role,
        });
      });
    }

    return list;
  }, [user, featureFamilies]);

  const effectiveFeature: GroupFeatureType = activeFeature || "emi";
  const activeWorkspaceId = featureSelectionMap[effectiveFeature] ?? "personal";

  // Find active workspace object within the scoped workspace list
  const activeWorkspace = useMemo<WorkspaceItem>(() => {
    const found = workspaces.find((w) => w.id === activeWorkspaceId);
    return found || workspaces[0] || DEFAULT_PERSONAL_WORKSPACE;
  }, [workspaces, activeWorkspaceId]);

  const isWorkspaceReady = useMemo<boolean>(() => {
    if (!isStorageHydrated) return false;
    if (activeWorkspaceId === "personal") return true;
    return !isLoading || featureFamilies.some((f) => f.id === activeWorkspaceId);
  }, [isStorageHydrated, activeWorkspaceId, isLoading, featureFamilies]);

  const switchWorkspace = useCallback(
    (id: WorkspaceId, featureOverride?: GroupFeatureType) => {
      const targetFeature = featureOverride || activeFeature || "emi";
      setFeatureSelectionMap((prev) => ({
        ...prev,
        [targetFeature]: id,
      }));
      try {
        localStorage.setItem(getFeatureStorageKey(targetFeature), String(id));
      } catch {
        // Ignore
      }
    },
    [activeFeature]
  );

  const contextValue = useMemo<WorkspaceContextType>(
    () => ({
      activeFeature,
      moduleTheme,
      isSubscriptionTheme,
      isDocumentTheme,
      isVehicleTheme,
      isDashboardTheme,
      activeWorkspace,
      workspaces,
      families,
      featureFamilies,
      isLoading,
      isWorkspaceReady,
      switchWorkspace,
      refreshWorkspaces,
    }),
    [
      activeFeature,
      moduleTheme,
      isSubscriptionTheme,
      isDocumentTheme,
      isVehicleTheme,
      isDashboardTheme,
      activeWorkspace,
      workspaces,
      families,
      featureFamilies,
      isLoading,
      isWorkspaceReady,
      switchWorkspace,
      refreshWorkspaces,
    ]
  );

  return (
    <WorkspaceContext.Provider value={contextValue}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return context;
}
