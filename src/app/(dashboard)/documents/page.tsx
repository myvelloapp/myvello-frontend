"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Layers,
  Layers as LucideLayers,
  FileText,
  FileText as LucideFileText,
  LayoutGrid,
  Sparkles,
} from "lucide-react";
import {
  Plus,
  Search,
  X,
  Calendar,
  Eye,
  EyeOff,
  SlidersHorizontal,
  MoreHorizontal,
  LayoutList,
  Archive,
  RotateCcw,
  RefreshCw,
  Trash2,
} from "@/components/icons/SolarIcons";
import { NavDocumentsIcon } from "@/components/icons/NavIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { TopRightFlowingWaves, BottomLeftFlowingWaves } from "@/components/layout/AppWaveBackground";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { QuotaRemainingBadge } from "@/components/common/QuotaRemainingBadge";
import { DocumentHeroCarousel3D } from "@/components/documents/DocumentHeroCarousel3D";
import { DocumentStatCardRow } from "@/components/documents/DocumentStatCardRow";
import { DocumentMiniCalendar } from "@/components/documents/DocumentMiniCalendar";
import { DocumentCard } from "@/components/documents/DocumentCard";
import {
  DocumentShareDownloadModal,
  type DocumentPackModalAction,
} from "@/components/documents/DocumentShareDownloadModal";
import { DocumentQuickViewer } from "@/components/documents/DocumentQuickViewer";
import { DocumentListSkeleton } from "@/components/documents/DocumentListSkeleton";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useDocumentPrivacyBlur } from "@/hooks/useDocumentPrivacyBlur";
import { useToast } from "@/context/ToastContext";
import { documentService } from "@/services/documentService";
import {
  dedupeRequest,
  listenQuickSync,
  onClearQuickCaches,
  shouldRefetchOnFocus,
} from "@/lib/quickSync";
import { CustomDropdown, type DropdownOption } from "@/components/ui/CustomDropdown";
import { getPresetMeta } from "@/lib/documents/presets";
import type {
  DocumentVaultStats,
  VaultDocument,
} from "@/types/document";
import { cn } from "@/lib/utils";

const ShareDocumentModal = dynamic(
  () => import("@/components/documents/ShareDocumentModal").then((m) => m.ShareDocumentModal),
  { ssr: false }
);

const docWorkspaceCache = new Map<
  string,
  { documents: VaultDocument[]; stats: DocumentVaultStats }
>();
onClearQuickCaches(() => {
  docWorkspaceCache.clear();
});

export default function DocumentsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { activeWorkspace, switchWorkspace, isWorkspaceReady } = useWorkspace();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [urgencyFilter, setUrgencyFilter] = useState<string>("all");
  const { isBlurred: isPrivacyBlurred, toggle: togglePrivacyBlur } = useDocumentPrivacyBlur();

  const [isDesktopFilterOpen, setIsDesktopFilterOpen] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [isMobileCalendarOpen, setIsMobileCalendarOpen] = useState(false);
  const [isTabMenuOpen, setIsTabMenuOpen] = useState(false);
  const [activeMenuDocId, setActiveMenuDocId] = useState<number | null>(null);

  const [shareTarget, setShareTarget] = useState<VaultDocument | null>(null);
  const [packModalTarget, setPackModalTarget] = useState<{
    doc: VaultDocument;
    action: DocumentPackModalAction;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VaultDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<number | null>(null);
  const [copyingLinkId, setCopyingLinkId] = useState<number | null>(null);
  const [sharingId, setSharingId] = useState<number | null>(null);
  const [quickViewDoc, setQuickViewDoc] = useState<VaultDocument | null>(null);
  const [loadingQuickViewId, setLoadingQuickViewId] = useState<number | null>(null);
  const [introFinished, setIntroFinished] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const tabMenuRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const scrollToolbarToTopOnMobile = () => {
    if (typeof window === "undefined" || window.innerWidth >= 640) return;
    requestAnimationFrame(() => {
      toolbarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const cacheKey = `${user?.id ?? "anon"}:${activeWorkspace.id}`;
  const cachedInit = docWorkspaceCache.get(cacheKey) ?? null;

  const [documents, setDocuments] = useState<VaultDocument[]>(cachedInit?.documents ?? []);
  const [stats, setStats] = useState<DocumentVaultStats | null>(cachedInit?.stats ?? null);
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState<string | number | null>(
    cachedInit ? activeWorkspace.id : null
  );
  const [isLoading, setIsLoading] = useState(!cachedInit);
  const lastFetchAtRef = useRef<number>(0);
  const requestSeqRef = useRef<number>(0);

  const isWorkspaceTransitioning =
    loadedWorkspaceId !== null && loadedWorkspaceId !== activeWorkspace.id;

  const loadDocuments = useCallback(
    async (isSilent = false) => {
      if (!isWorkspaceReady) return;
      const targetId = activeWorkspace.id;
      const targetType = activeWorkspace.type || "personal";
      const key = `${user?.id ?? "anon"}:${targetId}`;
      const seq = ++requestSeqRef.current;

      if (!isSilent && !docWorkspaceCache.has(key)) {
        setIsLoading(true);
      }

      try {
        const res = await dedupeRequest(`docs_list:${key}`, () =>
          documentService.getDocuments({
            status: "all",
            workspace_type: targetType,
            family_id: targetType === "family" ? targetId : undefined,
          })
        );
        if (seq !== requestSeqRef.current) return;
        lastFetchAtRef.current = Date.now();
        docWorkspaceCache.set(key, res);
        setDocuments(res.documents || []);
        setStats(res.stats);
        setLoadedWorkspaceId(targetId);
      } catch (err) {
        if (!isSilent) {
          console.error("Failed to load documents:", err);
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [isWorkspaceReady, activeWorkspace.id, activeWorkspace.type, user?.id]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const familyParam = Number(params.get("familyId"));
    if (familyParam && !Number.isNaN(familyParam) && familyParam > 0) {
      switchWorkspace(familyParam, "document");
      window.history.replaceState({}, "", "/documents");
    }
  }, [switchWorkspace]);

  useEffect(() => {
    const cached = docWorkspaceCache.get(cacheKey) ?? null;
    setDocuments(cached?.documents ?? []);
    setStats(cached?.stats ?? null);
    setLoadedWorkspaceId(cached ? activeWorkspace.id : null);
    setIsLoading(!cached);
  }, [cacheKey, activeWorkspace.id]);

  useEffect(() => {
    if (isWorkspaceReady) {
      loadDocuments();
    }
  }, [isWorkspaceReady, loadDocuments]);

  useEffect(() => {
    const unsub = listenQuickSync(["documents"], () => {
      if (Date.now() - lastFetchAtRef.current < 350) return;
      void loadDocuments(true);
    });
    const onFocus = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      void loadDocuments(true);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, [loadDocuments]);

  useEffect(() => {
    const closeMenus = () => setActiveMenuDocId(null);
    if (activeMenuDocId !== null) {
      document.addEventListener("click", closeMenus);
      return () => document.removeEventListener("click", closeMenus);
    }
  }, [activeMenuDocId]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (tabMenuRef.current && !tabMenuRef.current.contains(e.target as Node)) {
        setIsTabMenuOpen(false);
      }
    };
    if (isTabMenuOpen) {
      document.addEventListener("mousedown", onOutside);
      return () => document.removeEventListener("mousedown", onOutside);
    }
  }, [isTabMenuOpen]);

  const isInitialLoading =
    (isLoading && documents.length === 0 && !stats) || isWorkspaceTransitioning;

  useEffect(() => {
    if (isInitialLoading || introFinished) return;
    const t = setTimeout(() => setIntroFinished(true), 700);
    return () => clearTimeout(t);
  }, [isInitialLoading, introFinished]);

  const safeDocuments = useMemo(
    () => (isWorkspaceTransitioning ? [] : documents),
    [isWorkspaceTransitioning, documents]
  );

  const activeCount = useMemo(
    () => safeDocuments.filter((d) => d.status === "active").length,
    [safeDocuments]
  );
  const archivedCount = useMemo(
    () => safeDocuments.filter((d) => d.status === "archived").length,
    [safeDocuments]
  );

  const tabDocuments = useMemo(
    () => safeDocuments.filter((d) => d.status === activeTab),
    [safeDocuments, activeTab]
  );

  // Dynamic category filter options: only show document types present in user's added records
  const categoryFilterOptions = useMemo<DropdownOption[]>(() => {
    const presentTypes = new Map<string, { label: string; count: number }>();

    tabDocuments.forEach((doc) => {
      const key = doc.preset_type || "custom";
      const existing = presentTypes.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        const meta = getPresetMeta(key);
        presentTypes.set(key, {
          label: meta.shortLabel || meta.label,
          count: 1,
        });
      }
    });

    const dynamicOptions: DropdownOption[] = Array.from(presentTypes.entries())
      .sort((a, b) => a[1].label.localeCompare(b[1].label))
      .map(([key, info]) => ({
        value: key,
        label: info.label,
        badge: String(info.count),
        icon: (
          <div className="w-4 h-4 rounded-[5px] bg-amber-50 flex items-center justify-center text-[#EA580C] shrink-0">
            <LucideFileText className="w-2.5 h-2.5" strokeWidth={2.2} />
          </div>
        ),
      }));

    return [
      {
        value: "all",
        label: "All Categories",
        icon: (
          <div className="w-4 h-4 rounded-[5px] bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
            <LucideLayers className="w-2.5 h-2.5" strokeWidth={2.2} />
          </div>
        ),
      },
      ...dynamicOptions,
    ];
  }, [tabDocuments]);

  // Keep status filter matching Documents lifecycle statuses (EMI dropdown style)
  const statusFilterOptions = useMemo<DropdownOption[]>(() => {
    return [
      {
        value: "all",
        label: "All Statuses",
        icon: <span className="w-2 h-2 rounded-full bg-slate-400 inline-block shrink-0" />,
      },
      {
        value: "expired",
        label: "Expired",
        icon: <span className="w-2 h-2 rounded-full bg-rose-500 inline-block ring-2 ring-rose-500/20 shrink-0" />,
      },
      {
        value: "expiring_soon",
        label: "Expiring Soon",
        icon: <span className="w-2 h-2 rounded-full bg-amber-500 inline-block ring-2 ring-amber-500/20 shrink-0" />,
      },
      {
        value: "update_due",
        label: "Update Due",
        icon: <span className="w-2 h-2 rounded-full bg-orange-500 inline-block ring-2 ring-orange-500/20 shrink-0" />,
      },
      {
        value: "valid",
        label: "Valid",
        icon: <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block ring-2 ring-emerald-500/20 shrink-0" />,
      },
      {
        value: "lifetime",
        label: "Lifetime",
        icon: <span className="w-2 h-2 rounded-full bg-sky-500 inline-block ring-2 ring-sky-500/20 shrink-0" />,
      },
    ];
  }, []);

  // Reset category filter if selected type no longer exists in the current tab/workspace
  useEffect(() => {
    if (categoryFilter !== "all" && tabDocuments.length > 0) {
      const exists = tabDocuments.some((d) => (d.preset_type || "custom") === categoryFilter);
      if (!exists) {
        setCategoryFilter("all");
      }
    }
  }, [tabDocuments, categoryFilter]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tabDocuments.filter((doc) => {
      if (categoryFilter !== "all" && (doc.preset_type || "custom") !== categoryFilter) {
        return false;
      }
      if (urgencyFilter !== "all" && doc.lifecycle.urgency_status !== urgencyFilter) return false;

      if (q) {
        const hay = [
          doc.title,
          doc.holder_name,
          doc.issuing_authority,
          doc.document_number_masked,
          doc.preset_type,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [tabDocuments, categoryFilter, urgencyFilter, searchQuery]);

  const activeFiltersCount =
    (categoryFilter !== "all" ? 1 : 0) + (urgencyFilter !== "all" ? 1 : 0);

  const resetFilters = () => {
    setCategoryFilter("all");
    setUrgencyFilter("all");
    setSearchQuery("");
  };

  const handleDownloadDirect = async (doc: VaultDocument) => {
    const fileCount = doc.files_count ?? doc.files?.length ?? 0;
    if (fileCount > 1) {
      setPackModalTarget({ doc, action: "download" });
      return;
    }
    const file = doc.primary_file || doc.files?.[0];
    if (!file) {
      showToast("No attached file to download");
      return;
    }
    setDownloadingId(doc.id);
    try {
      const blob = await documentService.fetchFileBlob(doc.id, file.id, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.original_filename || `${doc.title}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`Downloaded ${doc.title}`);
    } catch {
      showToast("Failed to download encrypted document");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopyShareLink = async (doc: VaultDocument) => {
    const file = doc.primary_file || doc.files?.[0];
    if (!file) {
      showToast("No attached file to share");
      return;
    }
    setCopyingLinkId(doc.id);
    try {
      const res = await documentService.createShareLink(doc.id, {
        file_id: file.id,
        expires_in_minutes: 1440,
        share_channel: "secure_link",
      });
      await navigator.clipboard.writeText(res.share_url);
      setCopiedLinkId(doc.id);
      const expLabel = new Date(res.expires_at).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
      showToast(`Secure link copied (expires ${expLabel})`);
      setTimeout(() => setCopiedLinkId((prev) => (prev === doc.id ? null : prev)), 2500);
    } catch {
      showToast("Failed to copy secure link");
    } finally {
      setCopyingLinkId(null);
    }
  };

  const handleDirectShare = async (doc: VaultDocument) => {
    const fileCount = doc.files_count ?? doc.files?.length ?? 0;
    if (fileCount > 1) {
      setPackModalTarget({ doc, action: "share" });
      return;
    }
    const file = doc.primary_file || doc.files?.[0];
    if (!file) {
      showToast("No attached file to share");
      return;
    }
    setSharingId(doc.id);
    try {
      const blob = await documentService.fetchFileBlob(doc.id, file.id, false);
      const fileObj = new File(
        [blob],
        file.original_filename || `${doc.title}.pdf`,
        { type: file.mime_type || "application/octet-stream" }
      );

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [fileObj] })
      ) {
        await navigator.share({
          title: doc.title,
          files: [fileObj],
        });
        await documentService
          .logClientShare(doc.id, { file_id: file.id, share_channel: "native_share" })
          .catch(() => {});
      } else if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        const res = await documentService.createShareLink(doc.id, {
          file_id: file.id,
          expires_in_minutes: 60,
          share_channel: "secure_link",
        });
        await navigator.share({
          title: doc.title,
          url: res.share_url,
        });
      } else {
        // Rare fallback for browsers without Web Share API
        setShareTarget(doc);
      }
    } catch (err: unknown) {
      const e = err as { name?: string };
      if (e?.name !== "AbortError") {
        setShareTarget(doc);
      }
    } finally {
      setSharingId(null);
    }
  };

  const handleCopyNumber = async (doc: VaultDocument) => {
    try {
      const full = await documentService.getDocument(doc.id);
      if (!full.document_number) {
        showToast("No document number saved");
        return;
      }
      await navigator.clipboard.writeText(full.document_number);
      setCopiedId(doc.id);
      showToast("Document number copied");
      setTimeout(() => setCopiedId((prev) => (prev === doc.id ? null : prev)), 2200);
    } catch {
      showToast("Unable to copy document number");
    }
  };

  const handleArchiveOrRestore = async (doc: VaultDocument) => {
    setActiveMenuDocId(null);
    try {
      if (doc.status === "archived") {
        await documentService.restoreDocument(doc.id);
        showToast("Restored to active vault");
      } else {
        await documentService.archiveDocument(doc.id);
        showToast("Document archived");
      }
      loadDocuments(true);
    } catch {
      showToast("Failed to update document status");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await documentService.deleteDocument(deleteTarget.id);
      setDeleteTarget(null);
      showToast("Document permanently deleted");
      loadDocuments(true);
    } catch {
      showToast("Failed to delete document");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="relative flex flex-col">
        {/* Mobile Full-Bleed Sunset Orange 3D Hero Carousel */}
        <div className="lg:hidden sticky top-0 z-10 shrink-0">
          <DocumentHeroCarousel3D
            key={`mobile-doc-hero-${activeWorkspace.id}`}
            variant="mobile-hero"
            documents={safeDocuments}
            isLoading={isInitialLoading}
            isBlurred={isPrivacyBlurred}
            onAddNew={() => router.push("/documents/new")}
          />
        </div>

        {/* Scrolling Main Sheet */}
        <div className="relative z-20 lg:z-auto flex-1 flex flex-col">
          {/* Overlapping Liquid-Glass Orbs: Calendar (Left) | Privacy Blur & + Add (Right) */}
          <div className="lg:hidden absolute -top-7 left-0 right-0 z-30 px-4 flex items-center justify-between gap-2.5 pointer-events-none">
            <button
              type="button"
              onClick={() => setIsMobileCalendarOpen(true)}
              aria-label="Open Document Expiry Calendar"
              className="pointer-events-auto w-11 h-11 rounded-full btn-liquid-glass-orange text-white flex items-center justify-center cursor-pointer touch-manipulation"
            >
              <Calendar className="relative z-10 w-[18px] h-[18px] stroke-[2.2]" />
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={togglePrivacyBlur}
                aria-label={isPrivacyBlurred ? "Show document previews" : "Blur document previews"}
                className="pointer-events-auto w-11 h-11 rounded-full btn-liquid-glass-sun text-white flex items-center justify-center cursor-pointer touch-manipulation"
              >
                {isPrivacyBlurred ? (
                  <EyeOff className="relative z-10 w-[18px] h-[18px] stroke-[2.2]" />
                ) : (
                  <Eye className="relative z-10 w-[18px] h-[18px] stroke-[2.2]" />
                )}
              </button>

              <Link
                href="/documents/new"
                aria-label="Add Personal Document"
                className="pointer-events-auto w-14 h-14 rounded-full btn-liquid-glass-amber text-white flex items-center justify-center cursor-pointer touch-manipulation"
              >
                <Plus className="relative z-10 w-7 h-7 stroke-[2.65]" />
              </Link>
            </div>
          </div>

          {/* Unified Main Viewport */}
          <div className="relative flex-1 bg-[#FFFCF5] lg:bg-transparent shadow-[0_-10px_28px_-10px_rgba(120,53,15,0.2)] lg:shadow-none pt-[32px] lg:pt-6 -mb-[calc(5.5rem+env(safe-area-inset-bottom))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:mb-0 lg:pb-0 px-3.5 sm:px-6 lg:px-8 xl:px-10 overflow-x-clip select-none">
            <TopRightFlowingWaves
              theme="amber"
              gradientPrefix="doc-mobile"
              className="lg:hidden top-0 right-0 z-0"
            />

            <div className="relative z-10 max-w-[1360px] mx-auto">
              <div className="flex flex-col lg:flex-row items-start gap-5 lg:gap-6">
                {/* Left Column */}
                <div className="flex-1 min-w-0 space-y-3 sm:space-y-4 w-full">
                  {/* Page Heading + Workspace Badge */}
                  <div className="flex items-center justify-between gap-3 min-h-[32px] animate-emi-stat-in">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <h1 className="text-[22px] sm:text-2xl lg:text-[28px] font-black tracking-tight text-[#451A03] truncate">
                        Documents Vault
                      </h1>

                      <span
                        className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full text-xs font-bold border shadow-2xs bg-[#FFF4DB] text-[#78350F] border-[#F6D794]"
                        title="Current Active Workspace"
                      >
                        <MemberAvatarStack
                          members={activeWorkspace.members_preview}
                          count={activeWorkspace.members_count}
                          type={activeWorkspace.type}
                          size="sm"
                          theme="amber"
                        />
                        <span>{activeWorkspace.name}</span>
                      </span>
                    </div>
                  </div>

                  {/* 3 Stat Cards Row */}
                  <DocumentStatCardRow stats={stats} isLoading={isInitialLoading} />

                  {/* Section Header & Controls */}
                  <div ref={toolbarRef} className="relative z-30 flex items-center justify-between gap-2 pt-0.5 scroll-mt-3">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <h2 className="text-[19px] sm:text-xl font-black text-[#451A03] tracking-tight truncate">
                        {activeTab === "active" ? "Active Records" : "Archived Records"}
                      </h2>
                      <span className="text-sm sm:text-base font-extrabold text-[#EA580C] shrink-0">
                        ({filteredDocuments.length})
                      </span>
                      {activeTab === "active" && <QuotaRemainingBadge module="documents" />}
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      {/* Desktop Privacy Blur Toggle */}
                      <button
                        type="button"
                        onClick={togglePrivacyBlur}
                        title={isPrivacyBlurred ? "Show Thumbnails" : "Blur Thumbnails (Privacy)"}
                        className={cn(
                          "hidden sm:flex w-9 h-9 rounded-full border bg-white hover:bg-amber-50 items-center justify-center cursor-pointer transition-all shadow-2xs",
                          isPrivacyBlurred
                            ? "border-orange-300 bg-amber-50 text-[#C2410C]"
                            : "border-slate-200/90 text-slate-600"
                        )}
                      >
                        {isPrivacyBlurred ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>

                      {/* Search Toggle */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsSearchOpen((prev) => {
                            const next = !prev;
                            if (next) {
                              setIsDesktopFilterOpen(false);
                              setIsTabMenuOpen(false);
                              scrollToolbarToTopOnMobile();
                              setTimeout(() => searchInputRef.current?.focus(), 140);
                            }
                            return next;
                          });
                        }}
                        aria-label="Search documents"
                        className={cn(
                          "w-9 h-9 rounded-full border border-[#F8DFB1] bg-[#FFFBF2] hover:bg-[#FFF3DC] text-[#C2410C] shadow-2xs flex items-center justify-center cursor-pointer transition-all active:scale-95 touch-manipulation",
                          (isSearchOpen || searchQuery.trim() !== "") &&
                            "bg-[#FFF3DC] text-[#451A03] border-[#F6D794]"
                        )}
                      >
                        <Search className="w-4 h-4" />
                      </button>

                      {/* Filter Toggle */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsDesktopFilterOpen((p) => {
                            const next = !p;
                            if (next) {
                              setIsSearchOpen(false);
                              setIsTabMenuOpen(false);
                              scrollToolbarToTopOnMobile();
                            }
                            return next;
                          });
                        }}
                        aria-label="Filter documents"
                        className={cn(
                          "relative w-9 h-9 rounded-full border border-[#F8DFB1] bg-[#FFFBF2] hover:bg-[#FFF3DC] text-[#C2410C] shadow-2xs flex items-center justify-center cursor-pointer transition-all active:scale-95 touch-manipulation",
                          (isDesktopFilterOpen || activeFiltersCount > 0) &&
                            "bg-[#FFF3DC] text-[#451A03] border-[#F6D794]"
                        )}
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        {activeFiltersCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#EA580C] text-white text-[9px] font-black flex items-center justify-center">
                            {activeFiltersCount}
                          </span>
                        )}
                      </button>

                      {/* 3-Dot Status & Layout Menu */}
                      <div className="relative" ref={tabMenuRef}>
                        <button
                          type="button"
                          onClick={() =>
                            setIsTabMenuOpen((p) => {
                              const next = !p;
                              if (next) {
                                setIsSearchOpen(false);
                                setIsDesktopFilterOpen(false);
                                scrollToolbarToTopOnMobile();
                              }
                              return next;
                            })
                          }
                          aria-label="Tabs and layout"
                          className={cn(
                            "w-9 h-9 rounded-full border border-[#F8DFB1] bg-[#FFFBF2] hover:bg-[#FFF3DC] text-[#C2410C] shadow-2xs flex items-center justify-center cursor-pointer transition-all active:scale-95 touch-manipulation",
                            isTabMenuOpen &&
                              "bg-[#FFF3DC] text-[#451A03] border-[#F6D794] ring-2 ring-[#EA580C]/20"
                          )}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {isTabMenuOpen && (
                          <div className="absolute right-0 top-full mt-2 w-56 bg-[#FFFBF2] rounded-2xl shadow-[0_16px_38px_-10px_rgba(120,53,15,0.22)] border border-[#F8DFB1] p-1.5 z-40 animate-dropdown-reveal">
                            <div className="absolute -top-1.5 right-3.5 w-3 h-3 bg-[#FFFBF2] border-t border-l border-[#F8DFB1] rotate-45 z-10" />
                            <div className="relative z-20 space-y-0.5">
                            <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#92623D]">
                              Vault Status
                            </div>
                            {[
                              { key: "active" as const, label: "Active Documents", count: activeCount, icon: FileText },
                              { key: "archived" as const, label: "Archived", count: archivedCount, icon: Archive },
                            ].map((t) => {
                              const Icon = t.icon;
                              const sel = activeTab === t.key;
                              return (
                                <button
                                  key={t.key}
                                  type="button"
                                  onClick={() => {
                                    setActiveTab(t.key);
                                    setIsTabMenuOpen(false);
                                  }}
                                  className={cn(
                                    "w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer",
                                    sel ? "bg-[#FFF4DB] text-[#9A3412]" : "text-slate-700 hover:bg-slate-50"
                                  )}
                                >
                                  <span className="flex items-center gap-2">
                                    <Icon className="w-3.5 h-3.5" />
                                    {t.label}
                                  </span>
                                  <span
                                    className={cn(
                                      "px-2 py-0.5 rounded-full text-[10px]",
                                      sel ? "bg-[#EA580C] text-white" : "bg-slate-100 text-slate-600"
                                    )}
                                  >
                                    {t.count}
                                  </span>
                                </button>
                              );
                            })}

                            <div className="hidden sm:block">
                              <div className="my-1 border-t border-slate-100" />
                              <div className="px-3 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                View Layout
                              </div>
                              <div className="grid grid-cols-2 gap-1 px-1 pb-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setViewMode("grid");
                                    setIsTabMenuOpen(false);
                                  }}
                                  className={cn(
                                    "py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer",
                                    viewMode === "grid"
                                      ? "bg-[#FFF4DB] text-[#9A3412] border border-amber-300"
                                      : "text-slate-600 hover:bg-slate-50"
                                  )}
                                >
                                  <LayoutGrid className="w-3.5 h-3.5" />
                                  Grid
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setViewMode("list");
                                    setIsTabMenuOpen(false);
                                  }}
                                  className={cn(
                                    "py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer",
                                    viewMode === "list"
                                      ? "bg-[#FFF4DB] text-[#9A3412] border border-amber-300"
                                      : "text-slate-600 hover:bg-slate-50"
                                  )}
                                >
                                  <LayoutList className="w-3.5 h-3.5" />
                                  List
                                </button>
                              </div>
                            </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Desktop Add Button */}
                      <Link
                        href="/documents/new"
                        className="hidden sm:inline-flex h-9 px-4 rounded-full btn-gradient-amber text-white text-xs font-bold items-center gap-1.5 shadow-md shadow-orange-500/25 cursor-pointer touch-manipulation active:scale-95 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Add Document</span>
                      </Link>
                    </div>
                  </div>

                  {/* Collapsible Search & Urgency Filters (Strict mutual exclusivity) */}
                  {(isSearchOpen || isDesktopFilterOpen) && (
                    <div className="space-y-2.5 animate-emi-loan-in">
                      {isSearchOpen && (
                        <div className="flex items-center gap-2">
                          <div className="relative flex-1 min-w-0">
                            <Search className="w-4 h-4 text-[#C2410C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              ref={searchInputRef}
                              type="text"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search Aadhaar, Licence, Passport, holder name, or ID..."
                              className="w-full h-10 pl-9.5 pr-9 text-sm sm:text-xs font-medium text-[#451A03] bg-[#FFFFFA] border border-[#F8DFB1] rounded-full focus:outline-none focus:border-[#EA580C] shadow-2xs transition-colors placeholder:text-[#92623D]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (searchQuery) setSearchQuery("");
                                else setIsSearchOpen(false);
                              }}
                              className={cn(
                                "absolute right-2.5 top-1/2 -translate-y-1/2 text-[#92623D] hover:text-[#451A03] p-1 cursor-pointer items-center justify-center",
                                searchQuery ? "flex" : "hidden sm:flex"
                              )}
                              aria-label={searchQuery ? "Clear search" : "Close search"}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery("");
                              setIsSearchOpen(false);
                            }}
                            aria-label="Close search"
                            className="sm:hidden shrink-0 w-9 h-9 rounded-full bg-[#FFFBF2] border border-[#F8DFB1] text-[#C2410C] flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {isDesktopFilterOpen && (
                        <div className="flex items-center gap-1.5 sm:flex-wrap w-full sm:w-auto">
                          <CustomDropdown
                            value={categoryFilter}
                            onChange={setCategoryFilter}
                            options={categoryFilterOptions}
                            theme="amber"
                            portal
                            className="flex-1 min-w-0 sm:flex-none"
                            triggerClassName="rounded-full border-[#F8DFB1] bg-[#FFFBF2] hover:bg-[#FFF3DC] text-[#451A03] h-9 sm:h-10 px-2.5 sm:px-3 text-xs font-bold shadow-2xs"
                          />
                          <CustomDropdown
                            value={urgencyFilter}
                            onChange={setUrgencyFilter}
                            options={statusFilterOptions}
                            theme="amber"
                            portal
                            className="flex-1 min-w-0 sm:flex-none"
                            triggerClassName="rounded-full border-[#F8DFB1] bg-[#FFFBF2] hover:bg-[#FFF3DC] text-[#451A03] h-9 sm:h-10 px-2.5 sm:px-3 text-xs font-bold shadow-2xs"
                          />
                          {activeFiltersCount > 0 ? (
                            <>
                              <button
                                type="button"
                                onClick={resetFilters}
                                aria-label="Reset filters"
                                className="sm:hidden shrink-0 w-9 h-9 rounded-full bg-[#FFF3DC] border border-[#F6D794] text-[#C2410C] flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={resetFilters}
                                className="hidden sm:inline-flex h-10 items-center gap-1 px-3 rounded-full text-xs font-bold text-[#C2410C] bg-[#FFF3DC] hover:bg-[#FFECC7] border border-[#F6D794] shadow-2xs transition-colors cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Reset</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setIsDesktopFilterOpen(false)}
                              aria-label="Close filters"
                              className="sm:hidden shrink-0 w-9 h-9 rounded-full bg-[#FFFBF2] border border-[#F8DFB1] text-[#C2410C] flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Document Cards Feed */}
                  {isInitialLoading ? (
                    <DocumentListSkeleton viewMode={viewMode} />
                  ) : filteredDocuments.length === 0 ? (
                    <div className="bg-white rounded-[24px] border border-[#FCE8B8] shadow-[0_4px_24px_-6px_rgba(120,53,15,0.08)] p-8 sm:p-12 text-center space-y-4 animate-emi-loan-in">
                      <div className="w-16 h-16 rounded-2xl bg-[#FFF4DB] border border-[#F8DFAC] text-[#EA580C] flex items-center justify-center mx-auto">
                        <NavDocumentsIcon.Outline className="w-8 h-8" />
                      </div>
                      <div className="space-y-1 max-w-md mx-auto">
                        <h3 className="text-lg font-black text-[#451A03]">
                          {activeFiltersCount > 0 || searchQuery
                            ? "No matching documents found"
                            : activeTab === "archived"
                            ? "No archived documents"
                            : "Bring Your Personal Documents Together"}
                        </h3>
                        <p className="text-xs sm:text-sm font-medium text-[#9A6340]">
                          {activeFiltersCount > 0 || searchQuery
                            ? "Try adjusting your search or category filter."
                            : "Upload Aadhaar, Driving Licence, Passport, Marriage Certificate, or any PDF/image up to 10 MB — encrypted with AES-256-GCM."}
                        </p>
                      </div>
                      {activeFiltersCount > 0 || searchQuery ? (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-50 border border-amber-200 text-[#9A3412] text-xs font-extrabold cursor-pointer hover:bg-amber-100/70 transition-colors"
                        >
                          Reset Filters
                        </button>
                      ) : (
                        <Link
                          href="/documents/new"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-gradient-amber text-white text-sm font-extrabold shadow-[0_8px_22px_-4px_rgba(234,88,12,0.45)] hover:opacity-95 active:scale-95 transition-all"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Scan or Upload Document</span>
                        </Link>
                      )}
                    </div>
                  ) : (
                    <div
                      className={cn(
                        viewMode === "grid"
                          ? "grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-3"
                          : "space-y-3"
                      )}
                    >
                      {filteredDocuments.map((doc, idx) => (
                        <DocumentCard
                          key={doc.id}
                          doc={doc}
                          viewMode={viewMode}
                          isBlurred={isPrivacyBlurred}
                          isMenuOpen={activeMenuDocId === doc.id}
                          copiedId={copiedId}
                          downloadingId={downloadingId}
                          copiedLinkId={copiedLinkId}
                          copyingLinkId={copyingLinkId}
                          sharingId={sharingId}
                          animate={!introFinished && idx < 6}
                          animationDelayMs={idx * 55}
                          onOpen={(d) => router.push(`/documents/${d.id}`)}
                          isQuickViewLoading={loadingQuickViewId === doc.id}
                          onQuickView={async (d) => {
                            setActiveMenuDocId(null);
                            if (!d.primary_file) return;
                            setLoadingQuickViewId(d.id);
                            try {
                              const full = await documentService.getDocument(d.id);
                              setQuickViewDoc(full);
                            } catch {
                              showToast("Failed to load document pages");
                            } finally {
                              setLoadingQuickViewId(null);
                            }
                          }}
                          onShare={handleDirectShare}
                          onCopyLink={handleCopyShareLink}
                          onDownload={handleDownloadDirect}
                          onCopyNumber={handleCopyNumber}
                          onToggleMenu={(id) =>
                            setActiveMenuDocId((prev) => (prev === id ? null : id))
                          }
                          onEdit={(d) => router.push(`/documents/new?edit=${d.id}`)}
                          onArchiveOrRestore={handleArchiveOrRestore}
                          onDelete={(d) => {
                            setActiveMenuDocId(null);
                            setDeleteTarget(d);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Desktop Right Rail: Exact 375px width matching EMI & Subscriptions */}
                <div className="hidden lg:block w-[375px] shrink-0 space-y-4">
                  <DocumentHeroCarousel3D
                    key={`desktop-doc-hero-${activeWorkspace.id}`}
                    variant="desktop-widget"
                    documents={safeDocuments}
                    isLoading={isInitialLoading}
                    isBlurred={isPrivacyBlurred}
                    onAddNew={() => router.push("/documents/new")}
                  />

                  <DocumentMiniCalendar
                    documents={safeDocuments}
                    isExternalLoading={isInitialLoading}
                    isBlurred={isPrivacyBlurred}
                  />
                </div>
              </div>
            </div>

            {/* Mobile-Only Bottom-Left Amber Wave seamlessly blended inside sheet */}
            <BottomLeftFlowingWaves
              theme="amber"
              gradientPrefix="doc-mobile"
              className="lg:hidden fixed bottom-0 left-0 z-0"
            />
          </div>
        </div>
      </div>

      {/* Share Modal (Download + Native Share + WhatsApp/Gmail Link + Email Attachment) */}
      <ShareDocumentModal
        document={shareTarget}
        onClose={() => setShareTarget(null)}
        onShared={() => loadDocuments(true)}
      />

      {/* Mobile Calendar Modal (matches EMI & Subscriptions bottom sheet) */}
      {isMobileCalendarOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-scroll-lock="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 lg:hidden overscroll-none"
        >
          <div
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs transition-opacity touch-none"
            onClick={() => setIsMobileCalendarOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-[400px] bg-[#FFFCF5] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-amber-200/80 shadow-2xl p-4 sm:p-5 animate-sheet-up max-h-[88dvh] overflow-y-auto overscroll-contain">
            <div className="w-10 h-1 rounded-full bg-amber-300/60 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-3.5 px-0.5">
              <div>
                <h3 className="text-[15px] font-black text-[#451A03] leading-tight">
                  Document Calendar
                </h3>
                <p className="text-[11px] font-medium text-[#9A3412]/75 mt-0.5">
                  Expiry &amp; renewal milestones
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileCalendarOpen(false)}
                aria-label="Close document calendar"
                className="w-8 h-8 rounded-full bg-amber-100/75 hover:bg-amber-200/70 text-[#9A3412] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <DocumentMiniCalendar
              documents={safeDocuments}
              isExternalLoading={isInitialLoading}
              isBlurred={isPrivacyBlurred}
              onSelectEvent={() => setIsMobileCalendarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Mobile Filter Drawer */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:hidden">
          <div
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs"
            onClick={() => setIsMobileFilterOpen(false)}
          />
          <div className="relative z-10 w-full bg-white rounded-t-[26px] p-5 space-y-4 animate-sheet-up">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-[#451A03]">Filter Documents</h3>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-8 h-8 rounded-full bg-amber-50 text-[#9A3412] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-black text-[#946010] uppercase">Document Category</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter("all")}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-bold border",
                    categoryFilter === "all"
                      ? "bg-[#EA580C] text-white border-[#C2410C]"
                      : "bg-amber-50/60 text-[#78350F] border-[#FCE8B8]"
                  )}
                >
                  All Docs
                </button>
                {categoryFilterOptions
                  .filter((opt) => opt.value !== "all")
                  .map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCategoryFilter(opt.value)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs font-bold border",
                        categoryFilter === opt.value
                          ? "bg-[#EA580C] text-white border-[#C2410C]"
                          : "bg-amber-50/60 text-[#78350F] border-[#FCE8B8]"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-black text-[#946010] uppercase">Expiry / Renewal Status</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: "all", label: "All" },
                  { key: "expired", label: "Expired" },
                  { key: "expiring_soon", label: "Expiring Soon" },
                  { key: "update_due", label: "Update Due" },
                  { key: "valid", label: "Valid" },
                  { key: "lifetime", label: "Lifetime" },
                ].map((u) => (
                  <button
                    key={u.key}
                    type="button"
                    onClick={() => setUrgencyFilter(u.key)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-bold border",
                      urgencyFilter === u.key
                        ? "bg-[#EA580C] text-white border-[#C2410C]"
                        : "bg-amber-50/60 text-[#78350F] border-[#FCE8B8]"
                    )}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  resetFilters();
                  setIsMobileFilterOpen(false);
                }}
                className="flex-1 h-10 rounded-full border border-slate-200 text-xs font-bold text-slate-700"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="flex-1 h-10 rounded-full btn-gradient-amber text-white text-xs font-black"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs"
            onClick={() => !isDeleting && setDeleteTarget(null)}
          />
          <div className="relative z-10 w-full max-w-sm bg-white rounded-[24px] p-5 border border-amber-200 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#451A03]">Delete Document Permanently?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  This removes <strong>{deleteTarget.title}</strong> and wipes all encrypted attachments from private storage.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="flex-1 h-10 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete Forever"}
              </button>
            </div>
          </div>
        </div>
      )}
      {quickViewDoc && (
        <DocumentQuickViewer
          document={quickViewDoc}
          files={
            (quickViewDoc.files && quickViewDoc.files.length > 0
              ? quickViewDoc.files
              : quickViewDoc.primary_file
              ? [quickViewDoc.primary_file]
              : []
            ).filter((f) => f.is_current !== false)
          }
          onClose={() => setQuickViewDoc(null)}
        />
      )}
      <DocumentShareDownloadModal
        doc={packModalTarget?.doc ?? null}
        action={packModalTarget?.action ?? "download"}
        onClose={() => setPackModalTarget(null)}
      />
    </DashboardLayout>
  );
}
