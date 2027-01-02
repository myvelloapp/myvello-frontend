"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Calendar, Crown, Menu, X } from "@/components/icons/SolarIcons";
import { Sparkles } from "lucide-react";
import { DeleteConfirmationModal } from "@/components/common/DeleteConfirmationModal";
import { normalizePlanId } from "@/components/admin/PlanBadge";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { TopRightFlowingWaves, BottomLeftFlowingWaves } from "@/components/layout/AppWaveBackground";
import {
  DashboardHeroCarousel3D,
  getGreetingAndDate,
} from "@/components/dashboard/DashboardHeroCarousel3D";
import { DashboardWorkspaceSwitcher } from "@/components/dashboard/DashboardWorkspaceSwitcher";
import { UnifiedDashboardCalendar } from "@/components/dashboard/UnifiedDashboardCalendar";
import {
  DashboardStatRow,
  type DashboardMiniStats,
} from "@/components/dashboard/DashboardStatRow";
import { DashboardBottomPulseOutro } from "@/components/dashboard/DashboardBottomPulseOutro";
import {
  GarageSwipeSection,
  EmiSwipeSection,
  SubscriptionSwipeSection,
  DocumentsSwipeSection,
} from "@/components/dashboard/DashboardSwipeSections";
import {
  DASHBOARD_MODULE_META,
  type DashboardDueItem,
} from "@/components/dashboard/dashboardTypes";
import { MarkAsPaidModal, type MarkAsPaidTarget } from "@/components/common/MarkAsPaidModal";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useWorkspace, type WorkspaceId } from "@/context/WorkspaceContext";
import { useToast } from "@/context/ToastContext";
import { vehicleService } from "@/services/vehicleService";
import { emiService, type EmiListItem } from "@/services/emiService";
import { subscriptionService } from "@/services/subscriptionService";
import { documentService } from "@/services/documentService";
import {
  detectedEventService,
  type DetectedEventRecord,
} from "@/services/detectedEventService";
import {
  GROUP_FEATURE_ORDER,
  normalizeGroupFeatures,
  type GroupFeatureType,
} from "@/lib/groupFeatures";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  dedupeRequest,
  getQuickCache,
  listenQuickSync,
  setQuickCache,
  shouldRefetchOnFocus,
} from "@/lib/quickSync";
import { getVehicleDisplayTitle, formatVehicleDate } from "@/lib/vehicles/presets";
import { buildVehicleThumbnailGradient } from "@/lib/vehicles/tintGradient";
import { getCategoryVisualTheme } from "@/lib/categoryConfig";
import {
  computeSubscriptionDaysUntil,
  computeMonthlyEquivalent,
  getSubscriptionVisualTheme,
} from "@/lib/subscriptionBrands";
import {
  buildDraftFromExtractedEvent,
  saveScannedEmiDraft,
  buildSubscriptionDraftFromEvent,
  saveScannedSubscriptionDraft,
} from "@/lib/omniParser";
import { getPresetMeta } from "@/lib/documents/presets";
import type { Vehicle, VehicleDocumentItem } from "@/types/vehicle";
import type { Subscription } from "@/types/subscription";
import type { VaultDocument, DocumentFileMeta } from "@/types/document";

const RecordSubscriptionPaymentModal = dynamic(
  () =>
    import("@/components/subscriptions/RecordSubscriptionPaymentModal").then(
      (mod) => mod.RecordSubscriptionPaymentModal
    ),
  { ssr: false }
);

const VehicleInspectionViewer = dynamic(
  () =>
    import("@/components/vehicles/VehicleInspectionViewer").then(
      (mod) => mod.VehicleInspectionViewer
    ),
  { ssr: false }
);

const DocumentQuickViewer = dynamic(
  () =>
    import("@/components/documents/DocumentQuickViewer").then(
      (mod) => mod.DocumentQuickViewer
    ),
  { ssr: false }
);

const SmartDiscoveriesSheet = dynamic(
  () =>
    import("@/components/capture/SmartDiscoveriesSheet").then(
      (mod) => mod.SmartDiscoveriesSheet
    ),
  { ssr: false }
);

const ReceiptDropzoneModal = dynamic(
  () =>
    import("@/components/capture/ReceiptDropzoneModal").then(
      (mod) => mod.ReceiptDropzoneModal
    ),
  { ssr: false }
);

function DashboardContent() {
  const router = useRouter();
  const { user } = useAuth();
  const flags = useFeatureFlags();
  const activePlanId = normalizePlanId(
    (user as { current_plan_id?: string } | null)?.current_plan_id
  );
  const { workspaces, activeWorkspace, switchWorkspace, isWorkspaceReady } = useWorkspace();
  const { showToast } = useToast();

  const currency = user?.preferred_currency || "INR";

  // Synced with global WorkspaceContext so left sidebar switcher drives Dashboard on desktop
  const selectedWorkspaceId = activeWorkspace.id;
  const setSelectedWorkspaceId = useCallback(
    (id: WorkspaceId) => {
      switchWorkspace(id);
    },
    [switchWorkspace]
  );

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [emis, setEmis] = useState<EmiListItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [discoveries, setDiscoveries] = useState<DetectedEventRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Interactive modals
  const [isMobileCalendarOpen, setIsMobileCalendarOpen] = useState(false);
  const [isDiscoveriesOpen, setIsDiscoveriesOpen] = useState(false);
  const [isDropzoneOpen, setIsDropzoneOpen] = useState(false);
  const [isAddRecordOpen, setIsAddRecordOpen] = useState(false);
  const [selectedEmiForPay, setSelectedEmiForPay] = useState<MarkAsPaidTarget | null>(null);
  const [selectedSubForPay, setSelectedSubForPay] = useState<Subscription | null>(null);
  const [inspectTarget, setInspectTarget] = useState<{
    vehicle: Vehicle;
    documents: VehicleDocumentItem[];
  } | null>(null);
  const [quickViewTarget, setQuickViewTarget] = useState<{
    document: VaultDocument;
    files: DocumentFileMeta[];
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "emi" | "subscription";
    id: number;
    name: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.type === "emi") {
        await emiService.deleteEmi(deleteTarget.id);
        setEmis((prev) => prev.filter((item) => item.id !== deleteTarget.id));
        showToast("EMI deleted");
        void loadSingleModule("emi");
      } else {
        await subscriptionService.deleteSubscription(deleteTarget.id);
        setSubscriptions((prev) => prev.filter((item) => item.id !== deleteTarget.id));
        showToast("Subscription deleted");
        void loadSingleModule("subscription");
      }
      setDeleteTarget(null);
    } catch {
      showToast(
        deleteTarget.type === "emi"
          ? "Failed to delete EMI"
          : "Failed to delete subscription"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const activeWorkspaceObj = useMemo(
    () => workspaces.find((w) => w.id === selectedWorkspaceId) || workspaces[0],
    [workspaces, selectedWorkspaceId]
  );

  // Which modules are active in the selected workspace (Personal = all 4)
  const activeModules = useMemo<GroupFeatureType[]>(() => {
    if (!activeWorkspaceObj || activeWorkspaceObj.type !== "family") {
      return GROUP_FEATURE_ORDER;
    }
    return normalizeGroupFeatures(activeWorkspaceObj.features);
  }, [activeWorkspaceObj]);

  const isModuleEnabled = useCallback(
    (mod: GroupFeatureType) => activeModules.includes(mod),
    [activeModules]
  );

  const activeWorkspaceKey = `${activeWorkspaceObj?.id ?? "personal"}|${activeModules.join(",")}`;
  const lastLoadedKeyRef = useRef<string | null>(null);
  const lastFetchAtRef = useRef<number>(0);
  const requestSeqRef = useRef<number>(0);

  const loadSingleModule = useCallback(
    async (mod: GroupFeatureType) => {
      if (!activeModules.includes(mod)) return;
      const isFamily = activeWorkspaceObj?.type === "family";
      const familyParam = isFamily ? activeWorkspaceObj.id : "personal";
      const workspaceType = isFamily ? "family" : "personal";
      const cacheKey = `dashboard:${activeWorkspaceKey}`;

      try {
        if (mod === "vehicle") {
          const res = await dedupeRequest(`dash:veh:${familyParam}`, () =>
            vehicleService.getVehicles(familyParam)
          );
          const next = res.vehicles || [];
          setVehicles(next);
          const prev = getQuickCache<{ vehicles: Vehicle[]; emis: EmiListItem[]; subscriptions: Subscription[]; documents: VaultDocument[] }>(cacheKey);
          setQuickCache(cacheKey, { vehicles: next, emis: prev?.emis ?? emis, subscriptions: prev?.subscriptions ?? subscriptions, documents: prev?.documents ?? documents });
        } else if (mod === "emi") {
          const res = await dedupeRequest(`dash:emi:${familyParam}`, () =>
            emiService.getEmis({ family_id: isFamily ? activeWorkspaceObj.id : "personal" })
          );
          const next = res.emis || [];
          setEmis(next);
          const prev = getQuickCache<{ vehicles: Vehicle[]; emis: EmiListItem[]; subscriptions: Subscription[]; documents: VaultDocument[] }>(cacheKey);
          setQuickCache(cacheKey, { vehicles: prev?.vehicles ?? vehicles, emis: next, subscriptions: prev?.subscriptions ?? subscriptions, documents: prev?.documents ?? documents });
        } else if (mod === "subscription") {
          const res = await dedupeRequest(`dash:sub:${familyParam}`, () =>
            subscriptionService.getSubscriptions(
              isFamily
                ? { workspace_type: "family", family_id: activeWorkspaceObj.id, status: "active" }
                : { workspace_type: workspaceType, status: "active" }
            )
          );
          const next = res.subscriptions || [];
          setSubscriptions(next);
          const prev = getQuickCache<{ vehicles: Vehicle[]; emis: EmiListItem[]; subscriptions: Subscription[]; documents: VaultDocument[] }>(cacheKey);
          setQuickCache(cacheKey, { vehicles: prev?.vehicles ?? vehicles, emis: prev?.emis ?? emis, subscriptions: next, documents: prev?.documents ?? documents });
        } else if (mod === "document") {
          const res = await dedupeRequest(`dash:doc:${familyParam}`, () =>
            documentService.getDocuments(
              isFamily
                ? { workspace_type: "family", family_id: activeWorkspaceObj.id, status: "active" }
                : { workspace_type: workspaceType, status: "active" }
            )
          );
          const next = res.documents || [];
          setDocuments(next);
          const prev = getQuickCache<{ vehicles: Vehicle[]; emis: EmiListItem[]; subscriptions: Subscription[]; documents: VaultDocument[] }>(cacheKey);
          setQuickCache(cacheKey, { vehicles: prev?.vehicles ?? vehicles, emis: prev?.emis ?? emis, subscriptions: prev?.subscriptions ?? subscriptions, documents: next });
        }
        lastFetchAtRef.current = Date.now();
      } catch {
        // keep current state on transient error
      }
    },
    [activeWorkspaceObj, activeModules, activeWorkspaceKey, vehicles, emis, subscriptions, documents]
  );

  const loadDiscoveries = useCallback(async () => {
    try {
      const res = await dedupeRequest("dash:discoveries", () =>
        detectedEventService.getEvents({ status: "pending_review", per_page: 50 })
      );
      setDiscoveries(res.events || []);
    } catch {
      // keep existing state on transient error
    }
  }, []);

  const loadAllModules = useCallback(
    async (isSilent = false) => {
      const seq = ++requestSeqRef.current;
      const cacheKey = `dashboard:${activeWorkspaceKey}`;
      const cached = getQuickCache<{
        vehicles: Vehicle[];
        emis: EmiListItem[];
        subscriptions: Subscription[];
        documents: VaultDocument[];
      }>(cacheKey);

      if (cached) {
        setVehicles(cached.vehicles);
        setEmis(cached.emis);
        setSubscriptions(cached.subscriptions);
        setDocuments(cached.documents);
        setIsLoading(false);
      } else if (!isSilent) {
        setIsLoading(true);
      }

      const isFamily = activeWorkspaceObj?.type === "family";
      const familyParam = isFamily ? activeWorkspaceObj.id : "personal";
      const workspaceType = isFamily ? "family" : "personal";

      try {
        const [vehRes, emiRes, subRes, docRes, discRes] = await Promise.allSettled([
          activeModules.includes("vehicle")
            ? dedupeRequest(`dash:veh:${familyParam}`, () => vehicleService.getVehicles(familyParam))
            : Promise.resolve(null),
          activeModules.includes("emi")
            ? dedupeRequest(`dash:emi:${familyParam}`, () =>
                emiService.getEmis({
                  family_id: isFamily ? activeWorkspaceObj.id : "personal",
                })
              )
            : Promise.resolve(null),
          activeModules.includes("subscription")
            ? dedupeRequest(`dash:sub:${familyParam}`, () =>
                subscriptionService.getSubscriptions(
                  isFamily
                    ? { workspace_type: "family", family_id: activeWorkspaceObj.id, status: "active" }
                    : { workspace_type: workspaceType, status: "active" }
                )
              )
            : Promise.resolve(null),
          activeModules.includes("document")
            ? dedupeRequest(`dash:doc:${familyParam}`, () =>
                documentService.getDocuments(
                  isFamily
                    ? { workspace_type: "family", family_id: activeWorkspaceObj.id, status: "active" }
                    : { workspace_type: workspaceType, status: "active" }
                )
              )
            : Promise.resolve(null),
          dedupeRequest("dash:discoveries", () =>
            detectedEventService.getEvents({ status: "pending_review", per_page: 50 })
          ),
        ]);

        // Discard stale response if a newer workspace request started
        if (seq !== requestSeqRef.current) return;

        const nextVehicles =
          vehRes.status === "fulfilled" && vehRes.value
            ? vehRes.value.vehicles || []
            : !activeModules.includes("vehicle")
            ? []
            : cached?.vehicles ?? [];

        const nextEmis =
          emiRes.status === "fulfilled" && emiRes.value
            ? emiRes.value.emis || []
            : !activeModules.includes("emi")
            ? []
            : cached?.emis ?? [];

        const nextSubscriptions =
          subRes.status === "fulfilled" && subRes.value
            ? subRes.value.subscriptions || []
            : !activeModules.includes("subscription")
            ? []
            : cached?.subscriptions ?? [];

        const nextDocuments =
          docRes.status === "fulfilled" && docRes.value
            ? docRes.value.documents || []
            : !activeModules.includes("document")
            ? []
            : cached?.documents ?? [];

        if (vehRes.status === "fulfilled" || !activeModules.includes("vehicle")) {
          setVehicles(nextVehicles);
        }
        if (emiRes.status === "fulfilled" || !activeModules.includes("emi")) {
          setEmis(nextEmis);
        }
        if (subRes.status === "fulfilled" || !activeModules.includes("subscription")) {
          setSubscriptions(nextSubscriptions);
        }
        if (docRes.status === "fulfilled" || !activeModules.includes("document")) {
          setDocuments(nextDocuments);
        }
        if (discRes.status === "fulfilled" && discRes.value) {
          setDiscoveries(discRes.value.events || []);
        }

        setQuickCache(cacheKey, {
          vehicles: nextVehicles,
          emis: nextEmis,
          subscriptions: nextSubscriptions,
          documents: nextDocuments,
        });
        lastFetchAtRef.current = Date.now();
      } catch {
        // Keep existing state on transient errors
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [activeWorkspaceObj, activeModules, activeWorkspaceKey]
  );

  // Wait for WorkspaceContext hydration and only trigger once per workspace+modules key
  useEffect(() => {
    if (!isWorkspaceReady) return;
    if (lastLoadedKeyRef.current === activeWorkspaceKey) return;
    lastLoadedKeyRef.current = activeWorkspaceKey;
    loadAllModules(false);
  }, [isWorkspaceReady, activeWorkspaceKey, loadAllModules]);

  // Targeted real-time refresh listeners (each module refreshes ONLY itself; focus throttled 20s)
  useEffect(() => {
    const handleFocus = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      loadAllModules(true);
    };
    const unsubSync = listenQuickSync(
      ["emis", "subscriptions", "documents", "vehicles", "discoveries"],
      (channel) => {
        if (channel === "emis") void loadSingleModule("emi");
        else if (channel === "subscriptions") void loadSingleModule("subscription");
        else if (channel === "documents") void loadSingleModule("document");
        else if (channel === "vehicles") void loadSingleModule("vehicle");
        else if (channel === "discoveries") void loadDiscoveries();
      }
    );
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("focus", handleFocus);
      unsubSync();
    };
  }, [loadAllModules, loadSingleModule, loadDiscoveries]);

  // Unified items for Hero Banner (strictly filtered to <= 30 days inside hero) & Unified Calendar
  const unifiedDueItems = useMemo<DashboardDueItem[]>(() => {
    const items: DashboardDueItem[] = [];

    if (isModuleEnabled("vehicle")) {
      for (const v of vehicles) {
        if (v.status === "archived") continue;
        const targetDate = v.lifecycle?.target_date || null;
        const days = v.lifecycle?.days_until_due ?? null;
        if (!targetDate && days === null) continue;
        const grad = buildVehicleThumbnailGradient(v.dominant_tint, Boolean(v.image_url));
        items.push({
          key: `vehicle-${v.id}`,
          id: v.id,
          module: "vehicle",
          title: getVehicleDisplayTitle(v),
          subtitle: v.formatted_plate,
          primaryText: targetDate ? formatVehicleDate(targetDate) : v.formatted_plate,
          secondaryLabel: v.lifecycle?.target_date_label || "Renewal",
          dueDateIso: targetDate,
          daysUntilDue: days,
          imageUrl: v.image_url,
          isPhotoBlend: Boolean(v.image_url),
          href: `/vehicles/${v.id}`,
          gradientBg: grad.background,
          borderColor: grad.borderColor,
          rimColor: grad.borderColor,
        });
      }
    }

    if (isModuleEnabled("emi")) {
      for (const e of emis) {
        if (e.status !== "active") continue;
        const visual = getCategoryVisualTheme(e.loan_category, e.loan_name);
        items.push({
          key: `emi-${e.id}`,
          id: e.id,
          module: "emi",
          title: e.loan_name,
          subtitle: e.lender_name,
          primaryText: formatCurrency(e.emi_amount, e.currency || currency),
          secondaryLabel: e.loan_category,
          dueDateIso: e.next_due_date || null,
          daysUntilDue: e.days_remaining ?? null,
          imageUrl: visual.imageUrl,
          isPhotoBlend: visual.isPhoto,
          href: `/emis/${e.id}`,
          gradientBg: visual.heroGradient,
          borderColor: visual.rimColor,
          rimColor: visual.rimColor,
        });
      }
    }

    if (isModuleEnabled("subscription")) {
      for (const s of subscriptions) {
        if (s.status !== "active") continue;
        const days = computeSubscriptionDaysUntil(s.next_payment_date);
        const visual = getSubscriptionVisualTheme({
          name: s.name,
          merchant: s.merchant,
          categoryName: s.category?.name,
          websiteUrl: s.website_url,
        });
        items.push({
          key: `subscription-${s.id}`,
          id: s.id,
          module: "subscription",
          title: s.name,
          subtitle: s.category?.name || visual.shortLabel,
          primaryText: formatCurrency(s.amount, s.currency || currency),
          secondaryLabel: s.category?.name || "Subscription",
          dueDateIso: s.next_payment_date || null,
          daysUntilDue: days,
          imageUrl: s.logo_url || null,
          href: `/subscriptions/${s.id}`,
          gradientBg: visual.heroGradient,
          borderColor: visual.rimColor,
          rimColor: visual.rimColor,
          subMeta: {
            name: s.name,
            merchant: s.merchant,
            logoUrl: s.logo_url,
            websiteUrl: s.website_url,
            categoryName: s.category?.name,
          },
        });
      }
    }

    if (isModuleEnabled("document")) {
      for (const d of documents) {
        if (d.status === "archived" || d.validity_mode === "lifetime") continue;
        const targetDate = d.lifecycle?.target_date || d.expiry_date || d.next_renewal_date || null;
        const days = d.lifecycle?.days_until_due ?? null;
        if (!targetDate && days === null) continue;
        const preset = getPresetMeta(d.preset_type);
        const docRim = "#FB923C";
        items.push({
          key: `document-${d.id}`,
          id: d.id,
          module: "document",
          title: d.title,
          subtitle: preset.label,
          primaryText: targetDate ? formatVehicleDate(targetDate) : preset.label,
          secondaryLabel: preset.shortLabel || preset.label,
          dueDateIso: targetDate,
          daysUntilDue: days,
          imageUrl: null,
          href: `/documents/${d.id}`,
          gradientBg: "linear-gradient(180deg, #FFFFFF 0%, #FFF7ED 100%)",
          borderColor: docRim,
          rimColor: docRim,
          docMeta: {
            documentId: d.id,
            file: d.primary_file || d.files?.[0] || null,
            presetType: d.preset_type,
            title: d.title,
          },
        });
      }
    }

    return items;
  }, [vehicles, emis, subscriptions, documents, isModuleEnabled, currency]);

  const miniStats = useMemo<DashboardMiniStats>(() => {
    const activeVehiclesCount = isModuleEnabled("vehicle")
      ? vehicles.filter((v) => v.status !== "archived").length
      : 0;
    const activeEmis = isModuleEnabled("emi")
      ? emis.filter((e) => e.status === "active")
      : [];
    const activeSubs = isModuleEnabled("subscription")
      ? subscriptions.filter((s) => s.status === "active")
      : [];
    const activeDocsCount = isModuleEnabled("document")
      ? documents.filter((d) => d.status !== "archived").length
      : 0;

    const monthlyEmiSum = activeEmis.reduce(
      (sum, e) => sum + (Number(e.emi_amount) || 0),
      0
    );
    const monthlySubSum = activeSubs.reduce((sum, s) => {
      const amount =
        s.converted_amount != null && s.currency?.toUpperCase() !== currency.toUpperCase()
          ? Number(s.converted_amount)
          : Number(s.amount) || 0;
      return sum + computeMonthlyEquivalent(amount, s.billing_cycle, s.billing_interval);
    }, 0);

    const dueIn30Days = unifiedDueItems.filter(
      (item) =>
        item.daysUntilDue !== null &&
        item.daysUntilDue >= 0 &&
        item.daysUntilDue <= 30
    ).length;

    const overdueCount = unifiedDueItems.filter(
      (item) => item.daysUntilDue !== null && item.daysUntilDue < 0
    ).length;

    return {
      monthlyOutflow: Math.round(monthlyEmiSum + monthlySubSum),
      dueIn30Days,
      overdueCount,
      totalActiveItems:
        activeVehiclesCount + activeEmis.length + activeSubs.length + activeDocsCount,
    };
  }, [vehicles, emis, subscriptions, documents, unifiedDueItems, isModuleEnabled, currency]);

  const financialPulse = useMemo(() => {
    const activeEmis = isModuleEnabled("emi")
      ? emis.filter((e) => e.status === "active")
      : [];
    const activeSubs = isModuleEnabled("subscription")
      ? subscriptions.filter((s) => s.status === "active")
      : [];
    const monthlyEmis = activeEmis.reduce((sum, e) => sum + (Number(e.emi_amount) || 0), 0);
    const monthlySubs = activeSubs.reduce((sum, s) => {
      const amount =
        s.converted_amount != null && s.currency?.toUpperCase() !== currency.toUpperCase()
          ? Number(s.converted_amount)
          : Number(s.amount) || 0;
      return sum + computeMonthlyEquivalent(amount, s.billing_cycle, s.billing_interval);
    }, 0);
    const totalLoanRemaining = activeEmis.reduce(
      (sum, e) => sum + (Number(e.outstanding_principal) || 0),
      0
    );
    const totalLoanOriginal = activeEmis.reduce(
      (sum, e) => sum + (Number(e.original_loan_amount) || 0),
      0
    );
    return {
      monthlyEmis,
      monthlySubs,
      totalLoanRemaining,
      totalLoanOriginal,
      activeEmisCount: activeEmis.length,
      activeSubsCount: activeSubs.length,
    };
  }, [emis, subscriptions, isModuleEnabled, currency]);

  // Navigate to a module (preserving active group if enabled, else switching to Personal)
  const navigateToModule = useCallback(
    (mod: GroupFeatureType, targetPath?: string) => {
      const targetMeta = DASHBOARD_MODULE_META[mod];
      if (activeWorkspaceObj?.type === "family" && isModuleEnabled(mod)) {
        switchWorkspace(activeWorkspaceObj.id, mod);
      } else {
        switchWorkspace("personal", mod);
      }
      router.push(targetPath || targetMeta.route);
    },
    [activeWorkspaceObj, isModuleEnabled, switchWorkspace, router]
  );

  const handleInspectVehicle = useCallback(
    async (v: Vehicle) => {
      try {
        const full = await vehicleService.getVehicle(v.id);
        setInspectTarget({ vehicle: full, documents: full.documents || [] });
      } catch {
        router.push(`/vehicles/${v.id}`);
      }
    },
    [router]
  );

  const handleQuickViewDocument = useCallback(
    async (d: VaultDocument) => {
      if (d.files && d.files.length > 0) {
        setQuickViewTarget({ document: d, files: d.files });
        return;
      }
      try {
        const full = await documentService.getDocument(d.id);
        setQuickViewTarget({ document: full, files: full.files || [] });
      } catch {
        router.push(`/documents/${d.id}`);
      }
    },
    [router]
  );

  const { greeting, dateLabel } = useMemo(() => getGreetingAndDate(), []);
  const displayName = user?.name?.trim() || "there";

  const handleOpenMobileMenu = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:open_mobile_menu"));
    }
  };

  return (
    <DashboardLayout hideMobileHeader>
      <div className="relative flex flex-col">
        {/* Mobile-First Sticky Obsidian + Gold Hero Banner (top bar lives inside so sheet glides over it on scroll) */}
        <div className="lg:hidden sticky top-0 z-10 shrink-0">
          <div className="absolute top-0 left-0 right-0 z-30 min-h-18 sm:min-h-18 pt-[max(env(safe-area-inset-top,0px),0.625rem)] pb-1.5 sm:pt-0 sm:pb-0 px-3.5 sm:px-6 flex items-center justify-between select-none pointer-events-none">
            {/* PhonePe-style ultra-clean mobile hero top bar: Avatar (opens drawer) + Workspace pill */}
            <button
              type="button"
              onClick={handleOpenMobileMenu}
              aria-label="Open account menu"
              title={user?.name || "Menu"}
              className="pointer-events-auto relative w-9.5 h-9.5 rounded-full shadow-[0_4px_14px_-4px_rgba(10,9,8,0.45)] flex items-center justify-center active:scale-95 transition-all touch-manipulation shrink-0 cursor-pointer"
            >
              <span className="w-full h-full rounded-full bg-[#141210] border-2 border-[#FCD34D] overflow-hidden flex items-center justify-center">
                {user?.profile_photo ? (
                  <Image
                    src={user.profile_photo}
                    alt={user?.name || "Account"}
                    width={38}
                    height={38}
                    unoptimized
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="w-full h-full rounded-full bg-gradient-to-tr from-[#44403C] to-[#141210] text-amber-300 text-xs font-black flex items-center justify-center">
                    {user?.name ? user.name.trim().charAt(0).toUpperCase() : "J"}
                  </span>
                )}
              </span>

              {flags.enforce_plan_limits && activePlanId !== "free" && (
                <span
                  aria-label={activePlanId === "ultra" ? "Ultra Account" : "Pro Account"}
                  className={cn(
                    "absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center shadow-xs",
                    activePlanId === "ultra"
                      ? "bg-[#141210] border-[1.5px] border-[#FCD34D] text-[#FCD34D]"
                      : "bg-[#FCD34D] border-[1.5px] border-[#141210] text-[#141210]"
                  )}
                >
                  <Crown className="w-2.5 h-2.5" />
                </span>
              )}
            </button>

            <DashboardWorkspaceSwitcher
              workspaces={workspaces}
              activeWorkspaceId={selectedWorkspaceId}
              onSelect={setSelectedWorkspaceId}
              variant="hero-pill"
            />
          </div>

          <DashboardHeroCarousel3D
            variant="mobile-hero"
            items={unifiedDueItems}
            isLoading={isLoading}
            userName={user?.name}
            onAddNew={() => setIsAddRecordOpen(true)}
          />
        </div>

        {/* Main Platinum/Stone Sheet below Hero Banner */}
        <div className="relative z-20 lg:z-auto flex-1 flex flex-col">
          {/* Mobile Floating Action Orbs on Bottom Edge of Hero (Right-aligned: Smart Discoveries + Calendar) */}
          <div className="lg:hidden absolute -top-[22px] right-4 z-30 flex items-center gap-2.5 pointer-events-none">
            {discoveries.length > 0 && (
              <div className="relative pointer-events-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setIsDiscoveriesOpen(true)}
                  aria-label="Open Smart Discoveries"
                  className="relative w-11 h-11 rounded-full btn-liquid-glass-gold text-white flex items-center justify-center cursor-pointer touch-manipulation"
                >
                  <Sparkles className="relative z-10 w-[18px] h-[18px] stroke-[2.2] drop-shadow-[0_1.5px_2px_rgba(69,26,3,0.45)]" />
                </button>
                <span className="pointer-events-none absolute -top-1 -right-1 z-20 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-black flex items-center justify-center ring-2 ring-[#FDFBF7] shadow-xs">
                  {discoveries.length > 9 ? "9+" : discoveries.length}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsMobileCalendarOpen(true)}
              aria-label="Open Unified Calendar"
              className="pointer-events-auto w-11 h-11 rounded-full btn-liquid-glass-obsidian text-amber-200 flex items-center justify-center cursor-pointer touch-manipulation"
            >
              <Calendar className="relative z-10 w-[18px] h-[18px] stroke-[2.2]" />
            </button>
          </div>

          <div className="relative flex-1 bg-[#FDFBF7] lg:bg-transparent shadow-[0_-10px_28px_-10px_rgba(10,9,8,0.32)] lg:shadow-none pt-[28px] lg:pt-6 -mb-[calc(5.5rem+env(safe-area-inset-bottom))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:mb-0 lg:pb-0 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip">
            <TopRightFlowingWaves
              theme="obsidian"
              gradientPrefix="dashboard-mobile"
              className="lg:hidden top-0 right-0 z-0"
            />

            <div className="relative z-10 max-w-[1360px] mx-auto">
              <div className="flex flex-col lg:flex-row items-start gap-6">
                {/* Left / Main Column */}
                <div className="flex-1 min-w-0 w-full space-y-7 sm:space-y-8">
                  {/* Desktop Header Bar (Aligned level with right-rail banner, matching EMI Management) */}
                  <div className="hidden lg:flex items-center justify-between gap-4 !mb-5">
                    <div>
                      <h1 className="text-[28px] font-black tracking-tight text-[#141210] leading-tight">
                        {greeting}, {displayName}
                      </h1>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">
                        {dateLabel}
                        {activeWorkspaceObj?.type === "family"
                          ? ` • Showing ${activeModules.length} enabled module${activeModules.length > 1 ? "s" : ""} for ${activeWorkspaceObj.name}`
                          : " • All 4 modules • 30-day rolling due overview"}
                      </p>
                    </div>
                  </div>

                  {/* Desktop Classic Summary Cards + New Loan Remaining & Annual Sub Spend (Desktop ONLY) */}
                  <div className="hidden lg:block !mt-0 !mb-7">
                    <DashboardStatRow
                      stats={miniStats}
                      currency={currency}
                      isLoading={isLoading}
                      onOpenDueCalendar={() => setIsMobileCalendarOpen(true)}
                      loanRemaining={financialPulse.totalLoanRemaining}
                      loanPaidOffPct={
                        financialPulse.totalLoanOriginal > 0
                          ? Math.min(
                              100,
                              Math.max(
                                0,
                                Math.round(
                                  ((financialPulse.totalLoanOriginal -
                                    financialPulse.totalLoanRemaining) /
                                    financialPulse.totalLoanOriginal) *
                                    100
                                )
                              )
                            )
                          : 0
                      }
                      annualSubSpend={financialPulse.monthlySubs * 12}
                      activeEmisCount={financialPulse.activeEmisCount}
                      activeSubsCount={financialPulse.activeSubsCount}
                      onOpenEmis={() => navigateToModule("emi")}
                      onOpenSubscriptions={() => navigateToModule("subscription")}
                    />
                  </div>

                  {/* Quick Module Launcher Row (Exact pastel circle + pop-out 3D artwork style - mobile only) */}
                  <div className="grid lg:hidden grid-cols-4 gap-2 sm:gap-4 pt-4 pb-0 !mb-0 sm:pt-2 sm:pb-0 sm:!mb-0">
                    {(
                      [
                        {
                          mod: "vehicle" as const,
                          line1: "Garage",
                          line2: "Management",
                          iconSrc: "/images/menu-categories/garage-groups.svg",
                        },
                        {
                          mod: "emi" as const,
                          line1: "EMI",
                          line2: "Management",
                          iconSrc: "/images/menu-categories/emi-groups.svg",
                        },
                        {
                          mod: "subscription" as const,
                          line1: "Subscription",
                          line2: "Management",
                          iconSrc: "/images/menu-categories/sub-groups.svg",
                        },
                        {
                          mod: "document" as const,
                          line1: "Documents",
                          line2: "Vault",
                          iconSrc: "/images/menu-categories/doc-groups.svg",
                        },
                      ]
                    ).map(({ mod, line1, line2, iconSrc }) => {
                      const activeInGroup =
                        activeWorkspaceObj?.type !== "family" || isModuleEnabled(mod);

                      return (
                        <button
                          key={mod}
                          type="button"
                          onClick={() => navigateToModule(mod)}
                          className="group flex flex-col items-center gap-2.5 text-center cursor-pointer active:scale-95 transition-transform touch-manipulation"
                        >
                          <div
                            className={cn(
                              "relative w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center transition-transform duration-200 group-hover:-translate-y-0.5",
                              !activeInGroup && "opacity-60"
                            )}
                          >
                            <img
                              src={iconSrc}
                              alt={`${line1} ${line2}`}
                              className="w-14 h-14 sm:w-16 sm:h-16 object-contain pointer-events-none select-none"
                            />
                          </div>
                          <span className="text-[11px] sm:text-[12px] font-bold text-[#141210] leading-[1.2] tracking-tight">
                            {line1}
                            <br />
                            {line2}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Symmetrical Hairline Divider (30px top gap, 22px bottom gap matching THIS MONTH outro line) */}
                  <div className="lg:hidden !mt-[30px] !mb-0 pb-[22px] border-t border-[#ECE2CB]/75" />

                  {/* 4 Horizontal Swipeable Module Sections (Filtered by Option A) */}
                  {isModuleEnabled("vehicle") && (
                    <GarageSwipeSection
                      vehicles={vehicles}
                      currency={currency}
                      isLoading={isLoading}
                      onAdd={() => navigateToModule("vehicle", "/vehicles/new")}
                      onViewAll={() => navigateToModule("vehicle")}
                      onInspectVehicle={handleInspectVehicle}
                      onDownloadOrShare={(v) => router.push(`/vehicles/${v.id}`)}
                    />
                  )}

                  {isModuleEnabled("emi") && (
                    <EmiSwipeSection
                      emis={emis}
                      currency={currency}
                      isLoading={isLoading}
                      onAdd={() => navigateToModule("emi", "/emis/new")}
                      onViewAll={() => navigateToModule("emi")}
                      onMarkPaid={(loan) => setSelectedEmiForPay(loan)}
                      onDelete={(loan) =>
                        setDeleteTarget({
                          type: "emi",
                          id: loan.id,
                          name: loan.loan_name,
                        })
                      }
                    />
                  )}

                  {isModuleEnabled("subscription") && (
                    <SubscriptionSwipeSection
                      subscriptions={subscriptions}
                      currency={currency}
                      isLoading={isLoading}
                      onAdd={() => navigateToModule("subscription", "/subscriptions/new")}
                      onViewAll={() => navigateToModule("subscription")}
                      onRecordPayment={(sub) => setSelectedSubForPay(sub)}
                      onDelete={(sub) =>
                        setDeleteTarget({
                          type: "subscription",
                          id: sub.id,
                          name: sub.name,
                        })
                      }
                    />
                  )}

                  {isModuleEnabled("document") && (
                    <DocumentsSwipeSection
                      documents={documents}
                      isLoading={isLoading}
                      onAdd={() => navigateToModule("document", "/documents/new")}
                      onViewAll={() => navigateToModule("document")}
                      onQuickView={handleQuickViewDocument}
                    />
                  )}

                  {/* Option A Editorial Brand Signature + Stylish Bottom Swiper (Mobile Web ONLY) */}
                  {!isLoading && (
                    <div className="lg:hidden">
                      <DashboardBottomPulseOutro
                        monthlyOutflow={miniStats.monthlyOutflow}
                        currency={currency}
                        overdueCount={miniStats.overdueCount}
                        dueIn30Days={miniStats.dueIn30Days}
                        totalActiveItems={miniStats.totalActiveItems}
                        totalLoanRemaining={financialPulse.totalLoanRemaining}
                        totalLoanOriginal={financialPulse.totalLoanOriginal}
                        activeEmisCount={financialPulse.activeEmisCount}
                        activeSubsCount={financialPulse.activeSubsCount}
                        annualSubs={financialPulse.monthlySubs * 12}
                        onOpenCalendar={() => setIsMobileCalendarOpen(true)}
                        onOpenEmis={() => navigateToModule("emi")}
                        onOpenSubscriptions={() => navigateToModule("subscription")}
                      />
                    </div>
                  )}
                </div>

                {/* Desktop Right Rail: Obsidian Hero Carousel + Unified Calendar */}
                <div className="hidden lg:block w-[375px] shrink-0 space-y-4">
                  <DashboardHeroCarousel3D
                    variant="desktop-widget"
                    items={unifiedDueItems}
                    isLoading={isLoading}
                    userName={user?.name}
                    onAddNew={() => setIsAddRecordOpen(true)}
                  />
                  <UnifiedDashboardCalendar
                    items={unifiedDueItems}
                    activeModules={activeModules}
                    isLoading={isLoading}
                  />
                </div>
              </div>
            </div>

            <BottomLeftFlowingWaves
              theme="obsidian"
              gradientPrefix="dashboard-mobile"
              className="lg:hidden fixed bottom-0 left-0 z-0"
            />
          </div>
        </div>
      </div>

      {/* Mobile Unified Calendar Bottom Sheet */}
      {isMobileCalendarOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-scroll-lock="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 lg:hidden overscroll-none"
        >
          <div
            className="fixed inset-0 bg-[#0A0908]/60 backdrop-blur-xs touch-none"
            onClick={() => setIsMobileCalendarOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-[400px] bg-[#FDFBF7] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-[#ECE3CC] shadow-2xl p-4 sm:p-5 animate-sheet-up max-h-[88dvh] overflow-y-auto overscroll-contain">
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-3.5 px-0.5">
              <div>
                <h3 className="text-[15px] font-black text-[#141210] leading-tight">
                  Unified Calendar
                </h3>
                <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                  All active module dues &amp; expiries
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileCalendarOpen(false)}
                aria-label="Close calendar"
                className="w-8 h-8 rounded-full bg-[#ECEAE4] hover:bg-[#DFDBD1] text-[#1C1917] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <UnifiedDashboardCalendar
              items={unifiedDueItems}
              activeModules={activeModules}
              isLoading={isLoading}
              onSelectItem={() => setIsMobileCalendarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Add Record Popup / Bottom Sheet (matches existing Unified Calendar sheet style) */}
      {isAddRecordOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-scroll-lock="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overscroll-none"
        >
          <div
            className="fixed inset-0 bg-[#0A0908]/60 backdrop-blur-xs touch-none"
            onClick={() => setIsAddRecordOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-[400px] bg-[#FDFBF7] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-[#ECE3CC] shadow-2xl p-4 sm:p-5 animate-sheet-up max-h-[88dvh] overflow-y-auto overscroll-contain">
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-3.5 px-0.5">
              <div>
                <h3 className="text-[15px] font-black text-[#141210] leading-tight">
                  Add Record
                </h3>
                <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                  Choose a module to add to{" "}
                  {activeWorkspaceObj?.type === "family"
                    ? activeWorkspaceObj.name
                    : "your workspace"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddRecordOpen(false)}
                aria-label="Close add record"
                className="w-8 h-8 rounded-full bg-[#ECEAE4] hover:bg-[#DFDBD1] text-[#1C1917] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    mod: "vehicle" as const,
                    title: "Add Vehicle",
                    subtitle: "RC, insurance & PUC",
                    href: "/vehicles/new",
                    iconSrc: "/images/menu-categories/garage-groups.svg",
                    accent: "border-rose-200/80 bg-[#FDF6F7] hover:bg-[#FCEEF1]",
                  },
                  {
                    mod: "emi" as const,
                    title: "Add EMI",
                    subtitle: "Loans & reminders",
                    href: "/emis/new",
                    iconSrc: "/images/menu-categories/emi-groups.svg",
                    accent: "border-emerald-200/80 bg-[#EDF8F2] hover:bg-[#E1F4EA]",
                  },
                  {
                    mod: "subscription" as const,
                    title: "Add Subscription",
                    subtitle: "OTT, apps & bills",
                    href: "/subscriptions/new",
                    iconSrc: "/images/menu-categories/sub-groups.svg",
                    accent: "border-violet-200/80 bg-[#F5F3FF] hover:bg-[#EDE9FE]",
                  },
                  {
                    mod: "document" as const,
                    title: "Add Document",
                    subtitle: "IDs, cards & vault",
                    href: "/documents/new",
                    iconSrc: "/images/menu-categories/doc-groups.svg",
                    accent: "border-amber-200/80 bg-[#FFFCF5] hover:bg-[#FEF3C7]/60",
                  },
                ] as const
              )
                .filter(
                  (item) => activeWorkspaceObj?.type !== "family" || isModuleEnabled(item.mod)
                )
                .map((item) => (
                  <Link
                    key={item.mod}
                    href={item.href}
                    onClick={() => setIsAddRecordOpen(false)}
                    className={cn(
                      "flex flex-col items-start gap-2 rounded-2xl border p-3.5 transition-all active:scale-[0.97] touch-manipulation",
                      item.accent
                    )}
                  >
                    <img
                      src={item.iconSrc}
                      alt={item.title}
                      className="w-11 h-11 object-contain pointer-events-none select-none"
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] font-black text-[#141210] leading-tight truncate">
                        {item.title}
                      </p>
                      <p className="text-[10.5px] font-medium text-slate-500 mt-0.5 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </Link>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* EMI Mark as Paid Modal */}
      <MarkAsPaidModal
        isOpen={Boolean(selectedEmiForPay)}
        onClose={() => setSelectedEmiForPay(null)}
        emi={selectedEmiForPay}
        onSuccess={() => loadSingleModule("emi")}
      />

      {/* Subscription Mark as Paid Modal */}
      {selectedSubForPay && (
        <RecordSubscriptionPaymentModal
          subscription={selectedSubForPay}
          isOpen={Boolean(selectedSubForPay)}
          onClose={() => setSelectedSubForPay(null)}
          onSuccess={() => {
            setSelectedSubForPay(null);
            loadSingleModule("subscription");
          }}
        />
      )}

      {/* Vehicle MVD Quick Inspection Viewer */}
      {inspectTarget && (
        <VehicleInspectionViewer
          vehicle={inspectTarget.vehicle}
          documents={inspectTarget.documents}
          onClose={() => setInspectTarget(null)}
        />
      )}

      {/* Document Quick Viewer */}
      {quickViewTarget && (
        <DocumentQuickViewer
          document={quickViewTarget.document}
          files={quickViewTarget.files}
          onClose={() => setQuickViewTarget(null)}
        />
      )}

      {/* Smart Discoveries Modal (Unified Dashboard view) */}
      <SmartDiscoveriesSheet
        isOpen={isDiscoveriesOpen}
        onClose={() => setIsDiscoveriesOpen(false)}
        module="all"
        theme="obsidian"
        events={discoveries}
        onRefresh={() => {
          void loadDiscoveries();
        }}
        onOpenScanModal={() => setIsDropzoneOpen(true)}
        onEditDiscovery={(event) => {
          if (event.suggested_module === "emi") {
            saveScannedEmiDraft(
              buildDraftFromExtractedEvent(event.extracted_data, {
                discoveryId: event.id,
                source: event.source,
              })
            );
            router.push("/emis/new?from_scan=1");
          } else {
            saveScannedSubscriptionDraft(
              buildSubscriptionDraftFromEvent(event.extracted_data, {
                discoveryId: event.id,
                source: event.source,
              })
            );
            router.push("/subscriptions/new?from_scan=1");
          }
        }}
        onApprovalSuccess={() => {
          void loadDiscoveries();
          void loadAllModules(true);
        }}
      />

      {/* Web Receipt / PDF / Ctrl+V / SMS Scanner Modal (Obsidian Theme) */}
      <ReceiptDropzoneModal
        isOpen={isDropzoneOpen}
        onClose={() => setIsDropzoneOpen(false)}
        onSuccess={() => {
          void loadDiscoveries();
          void loadAllModules(true);
          setIsDiscoveriesOpen(true);
        }}
        theme="obsidian"
        defaultModule="auto"
      />

      {/* Delete Confirmation Modal (Unified MyVello Standard) */}
      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        theme="obsidian"
        title={`Delete ${deleteTarget?.type === "emi" ? "EMI" : "Subscription"}?`}
        description={
          deleteTarget ? (
            <>
              Are you sure you want to permanently delete{" "}
              <strong className="text-[#141210] font-bold">{deleteTarget.name}</strong>?
              This will remove all related records and free up your slot immediately.
            </>
          ) : null
        }
        confirmLabel={`Yes, Delete ${deleteTarget?.type === "emi" ? "EMI" : "Subscription"}`}
        isDeleting={isDeleting}
      />
    </DashboardLayout>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout hideMobileHeader>
          <div className="min-h-dvh bg-[#FDFBF7] flex items-center justify-center">
            <span className="w-6 h-6 border-2 border-[#B45309] border-t-transparent rounded-full animate-spin" />
          </div>
        </DashboardLayout>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
