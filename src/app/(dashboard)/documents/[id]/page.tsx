"use client";

import React, { useCallback, useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import {
  ArrowLeft,
  Loader2,
  X,
  Upload,
  RefreshCw,
  Plus,
  Eye,
  Trash2,
  Calendar,
} from "@/components/icons/SolarIcons";
import { DeleteConfirmationModal } from "@/components/common/DeleteConfirmationModal";
import { CustomDatePicker } from "@/components/ui/CustomDatePicker";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  DocumentDetailTopBar,
  DocumentDetailHeroCard,
  DocumentKpiCardsRow,
} from "@/components/documents/DocumentDetailSections";
import { DocumentDetailTabsCard } from "@/components/documents/DocumentDetailTabsCard";
import { DocumentQuickViewer } from "@/components/documents/DocumentQuickViewer";
import { DocumentPaperUploadSheet } from "@/components/documents/DocumentPaperUploadSheet";
import { EncryptedThumbnail } from "@/components/documents/EncryptedThumbnail";
import {
  DocumentShareDownloadModal,
  type DocumentPackModalAction,
} from "@/components/documents/DocumentShareDownloadModal";
import {
  DOCUMENT_FIELD_SCHEMAS,
  formatDocumentDate,
  getPresetMeta,
} from "@/lib/documents/presets";
import { documentService } from "@/services/documentService";
import {
  dedupeRequest,
  getQuickCache,
  listenQuickSync,
  setQuickCache,
  shouldRefetchOnFocus,
} from "@/lib/quickSync";
import { useToast } from "@/context/ToastContext";
import { useAppNavigation } from "@/context/NavigationContext";
import { useDocumentPrivacyBlur } from "@/hooks/useDocumentPrivacyBlur";
import {
  generateDocumentThumbnail,
  validateDocumentFile,
} from "@/lib/documents/documentThumbnail";
import type {
  DocumentFileMeta,
  DocumentMetadataField,
  DocumentPresetType,
  VaultDocument,
} from "@/types/document";

export default function DocumentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const { goBack } = useAppNavigation();
  const docId = Number(params.id);

  const [doc, setDoc] = useState<VaultDocument | null>(() =>
    !Number.isNaN(docId) ? getQuickCache<VaultDocument>(`doc_detail:${docId}`) ?? null : null
  );
  const [isLoading, setIsLoading] = useState(() =>
    !Number.isNaN(docId) ? !getQuickCache<VaultDocument>(`doc_detail:${docId}`) : true
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const lastFetchAtRef = useRef<number>(0);

  const { isBlurred: isPrivacyBlurred } = useDocumentPrivacyBlur();
  const [selectedFileId, setSelectedFileId] = useState<number | null>(null);

  const [revealNumber, setRevealNumber] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [copyingLink, setCopyingLink] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

  const [packModalAction, setPackModalAction] = useState<DocumentPackModalAction | null>(null);
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [uploadSheetMode, setUploadSheetMode] = useState<"append" | "replace" | null>(null);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const [deleteFileTarget, setDeleteFileTarget] = useState<{
    file: DocumentFileMeta;
    label: string;
  } | null>(null);
  const [isDeletingFile, setIsDeletingFile] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [quickViewState, setQuickViewState] = useState<{
    files: DocumentFileMeta[];
    initialFileId?: number | null;
  } | null>(null);

  // Smart fallback date confirm sheet — shown ONLY if AI couldn't read a new expiry date during renewal
  const [fallbackDatePrompt, setFallbackDatePrompt] = useState<{
    issueDate: string;
    expiryDate: string;
  } | null>(null);
  const [isSavingFallbackDates, setIsSavingFallbackDates] = useState(false);

  // Document Type Mismatch guard during renewal (prevents accidentally replacing e.g. Passport with DL/RC)
  const [renewMismatch, setRenewMismatch] = useState<{
    files: File[];
    thumbnails: (File | null)[];
    fileRoles: string[];
    detectedPreset: DocumentPresetType;
  } | null>(null);

  const loadDoc = useCallback(async (isSilent = false, forceFresh = false) => {
    if (!docId || Number.isNaN(docId)) {
      setErrorMsg("Invalid document ID.");
      setIsLoading(false);
      return;
    }
    const cacheKey = `doc_detail:${docId}`;
    const cached = getQuickCache<VaultDocument>(cacheKey);
    if (cached && !isSilent && !forceFresh) {
      setDoc(cached);
      setIsLoading(false);
    }
    try {
      const data = forceFresh
        ? await documentService.getDocument(docId)
        : await dedupeRequest(cacheKey, () => documentService.getDocument(docId));
      setQuickCache(cacheKey, data);
      lastFetchAtRef.current = Date.now();
      setDoc(data);
      setSelectedFileId((prev) => {
        if (prev && data.all_files?.some((f) => f.id === prev)) return prev;
        return data.files?.[0]?.id ?? data.all_files?.[0]?.id ?? null;
      });
    } catch {
      if (!cached) {
        setErrorMsg("Document not found or access denied.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [docId]);

  useEffect(() => {
    loadDoc();
  }, [loadDoc]);

  useEffect(() => {
    const unsub = listenQuickSync(["documents"], () => {
      if (Date.now() - lastFetchAtRef.current < 400) return;
      void loadDoc(true);
    });
    const onFocus = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      void loadDoc(true);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, [loadDoc]);

  const sortDocumentFiles = (list: DocumentFileMeta[]) => {
    const rank = (role: DocumentFileMeta["file_role"]) => {
      if (role === "primary" || role === "front") return 0;
      if (role === "back") return 1;
      if (role === "supporting") return 2;
      return 3;
    };
    return [...list].sort(
      (a, b) => rank(a.file_role) - rank(b.file_role) || a.id - b.id
    );
  };
  const allFiles: DocumentFileMeta[] = sortDocumentFiles(doc?.all_files || doc?.files || []);
  const activeFile = allFiles.find((f) => f.id === selectedFileId) || allFiles[0] || null;
  const currentFiles = allFiles.filter((f) => f.is_current !== false);
  const archivedFiles = allFiles.filter((f) => f.is_current === false);
  const heroCoverFile =
    doc?.primary_file ||
    currentFiles.find((f) => f.has_thumbnail) ||
    currentFiles[0] ||
    allFiles[0] ||
    null;

  const handleOpenPackModal = (action: DocumentPackModalAction) => {
    if (!doc || currentFiles.length === 0) {
      showToast(
        action === "download"
          ? "No attached file to download"
          : "No attached file to share"
      );
      return;
    }
    setPackModalAction(action);
  };

  const handleDownloadSingleFile = async (targetFile: DocumentFileMeta) => {
    if (!doc) return;
    setDownloading(true);
    try {
      const blob = await documentService.fetchFileBlob(doc.id, targetFile.id, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = targetFile.original_filename || doc.title;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast("Document downloaded");
      loadDoc(true, true);
    } catch {
      showToast("Failed to download document");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopy = async (label: string, val?: string | null) => {
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(label);
      showToast(`${label} copied`);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      showToast("Failed to copy");
    }
  };

  const handleCopyLink = async () => {
    if (!doc || !activeFile) return;
    setCopyingLink(true);
    try {
      const res = await documentService.createShareLink(doc.id, {
        file_id: activeFile.id,
        expires_in_minutes: 1440,
        share_channel: "secure_link",
      });
      await navigator.clipboard.writeText(res.share_url);
      setLinkCopied(true);
      showToast("Secure share link copied");
      loadDoc(true, true);
      setTimeout(() => setLinkCopied(false), 2200);
    } catch {
      showToast("Failed to copy secure link");
    } finally {
      setCopyingLink(false);
    }
  };

  const getManageFileLabel = (file: DocumentFileMeta, idx: number, group: DocumentFileMeta[]) => {
    const sameRole = group.filter((f) => f.file_role === file.file_role);
    const roleIdx = sameRole.findIndex((f) => f.id === file.id);
    switch (file.file_role) {
      case "front":
        return sameRole.length > 1 ? `Front ${roleIdx + 1}` : "Front";
      case "back":
        return sameRole.length > 1 ? `Back ${roleIdx + 1}` : "Back";
      case "primary":
        if (sameRole.length > 1) return `Page ${roleIdx + 1}`;
        return group.length > 1 ? "Main" : "Main Copy";
      case "supporting":
        return sameRole.length > 1 ? `Attachment ${roleIdx + 1}` : "Attachment";
      default:
        return group.length > 1 ? `Page ${idx + 1}` : "Main Copy";
    }
  };

  const mergeExtractedMetadata = (
    existing: DocumentMetadataField[] | undefined,
    extMeta: unknown,
    extExtraFields: unknown,
    presetType: DocumentPresetType
  ): DocumentMetadataField[] | null => {
    const schemaLabels = new Map<string, string>(
      (DOCUMENT_FIELD_SCHEMAS[presetType] || []).map((f) => [f.key, f.label])
    );
    const merged = new Map<string, DocumentMetadataField>();
    for (const item of existing || []) {
      if (item?.key && item?.label && item?.value) {
        merged.set(item.key, { ...item });
      }
    }

    let addedOrChanged = false;
    if (extMeta && typeof extMeta === "object" && !Array.isArray(extMeta)) {
      for (const [rawKey, rawVal] of Object.entries(extMeta as Record<string, unknown>)) {
        const val = typeof rawVal === "string" ? rawVal.trim() : "";
        if (!val) continue;
        const label =
          schemaLabels.get(rawKey) ||
          rawKey
            .replace(/_/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase());
        merged.set(rawKey, { key: rawKey, label, value: val });
        addedOrChanged = true;
      }
    } else if (Array.isArray(extMeta)) {
      for (const item of extMeta) {
        const obj = item as Partial<DocumentMetadataField>;
        if (obj?.key && obj?.label && typeof obj?.value === "string" && obj.value.trim()) {
          merged.set(obj.key, {
            key: obj.key,
            label: obj.label,
            value: obj.value.trim(),
          });
          addedOrChanged = true;
        }
      }
    }

    if (Array.isArray(extExtraFields)) {
      for (const ef of extExtraFields) {
        const obj = ef as { label?: unknown; value?: unknown };
        const lbl = typeof obj?.label === "string" ? obj.label.trim() : "";
        const val = typeof obj?.value === "string" ? obj.value.trim() : "";
        if (!lbl || !val) continue;
        const key = `custom_${lbl.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 40)}`;
        merged.set(key, { key, label: lbl, value: val });
        addedOrChanged = true;
      }
    }

    return addedOrChanged ? Array.from(merged.values()) : null;
  };

  const commitRenewalUpload = async (
    validFiles: File[],
    thumbnails: (File | null)[],
    fileRoles: string[],
    opts: {
      issueDate?: string;
      expiryDate?: string;
      nextRenewalDate?: string;
      aiUpdates?: Partial<VaultDocument>;
    } = {}
  ) => {
    if (!doc) return;
    const { issueDate, expiryDate, nextRenewalDate, aiUpdates = {} } = opts;

    let updated = await documentService.uploadAdditionalFiles(doc.id, {
      files: validFiles,
      thumbnails,
      file_roles: fileRoles,
      is_renewal: true,
      issue_date: issueDate,
      expiry_date: expiryDate,
      next_renewal_date: nextRenewalDate,
    });

    const extraUpdatePayload: Partial<VaultDocument> = { ...aiUpdates };
    if (expiryDate && doc.validity_mode === "lifetime") {
      extraUpdatePayload.validity_mode = "expirable";
    } else if (!expiryDate && nextRenewalDate && doc.validity_mode === "lifetime") {
      extraUpdatePayload.validity_mode = "periodic_update";
    }

    const keysToSync = Object.keys(extraUpdatePayload).filter(
      (k) => k !== "issue_date" && k !== "expiry_date" && k !== "next_renewal_date"
    );
    if (keysToSync.length > 0) {
      updated = await documentService.updateDocument(doc.id, extraUpdatePayload);
    }

    setDoc(updated);
    setQuickCache(`doc_detail:${doc.id}`, updated);
    setSelectedFileId(updated.files?.[0]?.id ?? null);

    const newDetectedDate = expiryDate || nextRenewalDate;
    if (newDetectedDate) {
      showToast(
        `Renewed copy saved & validity updated to ${formatDocumentDate(newDetectedDate)}!`
      );
    } else if (doc.validity_mode !== "lifetime") {
      showToast("Renewed copy saved! Please confirm the new expiry date.");
      setFallbackDatePrompt({
        issueDate: issueDate || new Date().toISOString().slice(0, 10),
        expiryDate: "",
      });
    } else {
      showToast("Renewed copy saved & previous version archived!");
    }
  };

  const handleFilesSubmitted = async (rawFiles: File[], mode: "append" | "replace") => {
    if (!doc || rawFiles.length === 0) return;

    const validFiles: File[] = [];
    for (const f of rawFiles.slice(0, 5)) {
      const err = validateDocumentFile(f);
      if (err) {
        showToast(err);
        continue;
      }
      validFiles.push(f);
    }
    if (validFiles.length === 0) return;

    setIsUploadingFiles(true);
    try {
      // Generate cover thumbnails in parallel
      const thumbResults = await Promise.all(
        validFiles.map((f) => generateDocumentThumbnail(f).catch(() => null))
      );
      const thumbnails = thumbResults.map((t) => t?.thumbnailFile ?? null);

      // Assign smart file roles (Main / Back / Attachment)
      const hasPrimary = currentFiles.some(
        (f) => f.file_role === "primary" || f.file_role === "front"
      );
      const hasBack = currentFiles.some((f) => f.file_role === "back");
      const fileRoles = validFiles.map((_, idx) => {
        if (mode === "replace") {
          if (idx === 0) return "primary";
          if (idx === 1 && validFiles.length === 2) return "back";
          return "supporting";
        }
        if (!hasPrimary && idx === 0) return "primary";
        if (!hasBack && ((hasPrimary && idx === 0 && validFiles.length === 1) || (!hasPrimary && idx === 1 && validFiles.length === 2))) {
          return "back";
        }
        return "supporting";
      });

      if (mode === "append") {
        const updated = await documentService.uploadAdditionalFiles(doc.id, {
          files: validFiles,
          thumbnails,
          file_roles: fileRoles,
          is_renewal: false,
        });
        setDoc(updated);
        setQuickCache(`doc_detail:${doc.id}`, updated);
        showToast(
          validFiles.length === 1
            ? "Page encrypted & added!"
            : `${validFiles.length} pages encrypted & added!`
        );
        return;
      }

      // 1-Step Auto-AI Renewal (Exact Garage Flow + Mismatch Guard + Safe Metadata Merge)
      let issueDate: string | undefined;
      let expiryDate: string | undefined;
      let nextRenewalDate: string | undefined;
      const aiUpdates: Partial<VaultDocument> = {};

      try {
        const res = await documentService.analyzeDocumentsWithAi<Record<string, unknown>>(
          validFiles
        );
        const ext = res?.data && typeof res.data === "object" ? res.data : null;
        if (ext) {
          const str = (key: string) => {
            const v = ext[key];
            return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
          };
          const isIsoDate = (v: string | null) =>
            Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v));

          const detectedPreset = str("preset_type") as DocumentPresetType | null;
          const confidence = typeof ext.confidence === "number" ? ext.confidence : 0;
          if (
            detectedPreset &&
            detectedPreset !== "custom" &&
            doc.preset_type !== "custom" &&
            detectedPreset !== doc.preset_type &&
            confidence >= 60
          ) {
            setRenewMismatch({
              files: validFiles,
              thumbnails,
              fileRoles,
              detectedPreset,
            });
            setIsUploadingFiles(false);
            return;
          }

          const extIssue = str("issue_date");
          const extExpiry = str("expiry_date");
          const extNext = str("suggested_renewal_date") || str("next_renewal_date");
          if (isIsoDate(extIssue)) {
            issueDate = extIssue!;
            aiUpdates.issue_date = extIssue!;
          }
          if (isIsoDate(extExpiry)) {
            expiryDate = extExpiry!;
            aiUpdates.expiry_date = extExpiry!;
          }
          if (isIsoDate(extNext)) {
            nextRenewalDate = extNext!;
            aiUpdates.next_renewal_date = extNext!;
          }

          const holderName = str("holder_name");
          const authority = str("issuing_authority");
          const docNo = str("document_number");
          if (holderName) aiUpdates.holder_name = holderName;
          if (authority) aiUpdates.issuing_authority = authority;
          if (docNo) aiUpdates.document_number = docNo;

          const mergedMeta = mergeExtractedMetadata(
            doc.metadata,
            ext.metadata,
            ext.extra_fields,
            doc.preset_type
          );
          if (mergedMeta) {
            aiUpdates.metadata = mergedMeta;
          }
        }
      } catch {
        // Graceful fallback when AI scan is unavailable
      }

      await commitRenewalUpload(validFiles, thumbnails, fileRoles, {
        issueDate,
        expiryDate,
        nextRenewalDate,
        aiUpdates,
      });
    } catch {
      showToast(
        mode === "replace"
          ? "Failed to save renewed copy"
          : "Failed to add document pages"
      );
    } finally {
      setIsUploadingFiles(false);
    }
  };

  const handleSaveFallbackDates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc || !fallbackDatePrompt) return;
    setIsSavingFallbackDates(true);
    try {
      const payload: Partial<VaultDocument> = {};
      if (fallbackDatePrompt.issueDate) payload.issue_date = fallbackDatePrompt.issueDate;
      if (fallbackDatePrompt.expiryDate) {
        if (doc.validity_mode === "periodic_update") {
          payload.next_renewal_date = fallbackDatePrompt.expiryDate;
        } else {
          payload.expiry_date = fallbackDatePrompt.expiryDate;
          if (doc.validity_mode === "lifetime") {
            payload.validity_mode = "expirable";
          }
        }
      }
      if (Object.keys(payload).length > 0) {
        const updated = await documentService.updateDocument(doc.id, payload);
        setDoc(updated);
        setQuickCache(`doc_detail:${doc.id}`, updated);
        showToast("Document dates updated!");
      }
      setFallbackDatePrompt(null);
    } catch {
      showToast("Failed to update dates");
    } finally {
      setIsSavingFallbackDates(false);
    }
  };

  const handleConfirmDeleteFile = async () => {
    if (!doc || !deleteFileTarget) return;
    setIsDeletingFile(true);
    try {
      await documentService.deleteFile(doc.id, deleteFileTarget.file.id);
      showToast(`${deleteFileTarget.label} removed`);
      setDeleteFileTarget(null);
      await loadDoc(true, true);
    } catch {
      showToast("Failed to remove file");
    } finally {
      setIsDeletingFile(false);
    }
  };

  const handleArchiveRestore = async () => {
    if (!doc) return;
    setIsArchiving(true);
    try {
      if (doc.status === "archived") {
        await documentService.restoreDocument(doc.id);
        showToast("Restored to active vault");
      } else {
        await documentService.archiveDocument(doc.id);
        showToast("Document archived");
      }
      loadDoc(true, true);
    } catch {
      showToast("Failed to update status");
    } finally {
      setIsArchiving(false);
    }
  };

  const handleRevokeShareLink = async (shareId: number) => {
    if (!doc) return;
    try {
      await documentService.revokeShareLink(doc.id, shareId);
      showToast("Share link revoked");
      loadDoc(true, true);
    } catch {
      showToast("Could not revoke link");
    }
  };

  const handleDelete = async () => {
    if (!doc) return;
    setIsDeleting(true);
    try {
      await documentService.deleteDocument(doc.id);
      showToast("Document permanently deleted");
      router.replace("/documents");
    } catch {
      showToast("Failed to delete document");
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <div className="relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-8 pb-10 space-y-3.5 sm:space-y-5 animate-pulse">
          {/* Top Bar Skeleton */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="lg:hidden w-10 h-10 rounded-[14px] bg-amber-100/80" />
              <div className="h-6 w-32 sm:w-40 rounded-lg bg-amber-200/50" />
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="w-10 h-10 rounded-[14px] bg-orange-200/60" />
              <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-amber-100" />
              <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-amber-100" />
              <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-amber-100" />
              <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-amber-100" />
            </div>
          </div>

          {/* Showroom Hero Card Skeleton */}
          <div className="bg-white rounded-[24px] border border-[#F8DFB1]/90 overflow-hidden p-0 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-0 sm:gap-5">
            <div className="w-full sm:w-[116px] h-48 sm:h-[110px] rounded-none sm:rounded-[16px] bg-gradient-to-b from-[#FFFDF9] to-[#FFECD2]/75 shrink-0" />
            <div className="px-4 pt-4 pb-4 sm:p-0 flex-1 flex flex-col items-center sm:items-start gap-2.5">
              <div className="h-5 w-48 sm:w-64 rounded-lg bg-amber-100" />
              <div className="h-6 w-36 rounded-xl bg-[#FFF3DC]" />
              <div className="w-full sm:w-56 pt-2.5 mt-1 border-t border-amber-100 sm:border-0 sm:pt-0 sm:mt-0 flex items-center justify-center sm:justify-start gap-4">
                <div className="h-3.5 w-16 rounded bg-[#FFF3DC]" />
                <div className="h-3.5 w-14 rounded bg-[#FFF3DC]" />
                <div className="h-3.5 w-14 rounded bg-[#FFF3DC]" />
              </div>
            </div>
          </div>

          {/* 3-Col Mobile / 4-Col Desktop KPI Skeleton */}
          <div className="grid grid-cols-3 sm:grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="bg-white rounded-[16px] sm:rounded-[18px] border border-[#F8DFB1]/90 p-2.5 sm:p-3.5 flex flex-col sm:flex-row items-center gap-2"
              >
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FFF3DC] shrink-0" />
                <div className="w-full flex flex-col items-center sm:items-start gap-1.5">
                  <div className="h-3 w-14 rounded bg-amber-100" />
                  <div className="h-2.5 w-16 rounded bg-[#FFF3DC]" />
                  <div className="h-2 w-10 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>

          {/* Unified 2-Tab Card Skeleton (Matches Garage Vehicle Papers Card) */}
          <div className="bg-white rounded-[24px] border border-[#F8DFB1]/90 overflow-hidden">
            <div className="px-4 sm:px-6 pt-3.5 pb-3 border-b border-amber-100 flex items-center gap-2">
              <div className="h-7 w-32 rounded-full bg-[#FFF3DC]" />
              <div className="h-7 w-18 rounded-full bg-slate-100" />
            </div>
            <div className="p-4 sm:p-6 space-y-3">
              <div className="rounded-[20px] border border-amber-100 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-[14px] bg-[#FFF3DC] shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-32 rounded bg-amber-100" />
                    <div className="h-2.5 w-44 rounded bg-[#FFF3DC]" />
                  </div>
                </div>
                <div className="pt-2.5 border-t border-amber-100/80 flex items-center gap-2">
                  <div className="flex-1 h-8.5 rounded-full bg-[#FFF3DC]" />
                  <div className="w-8.5 h-8.5 rounded-full bg-amber-50" />
                  <div className="w-8.5 h-8.5 rounded-full bg-amber-50" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (errorMsg || !doc) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="text-lg font-black text-[#451A03]">{errorMsg || "Document not found"}</h1>
          <Link
            href="/documents"
            className="inline-flex h-10 px-5 rounded-full btn-gradient-amber text-white text-xs font-black items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Documents</span>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const vaultLabel =
    doc.ownership_type === "family_shared" && doc.family?.name
      ? doc.family.name
      : "Documents Vault";

  return (
    <DashboardLayout hideHeader isPopup={true}>
      {/* Desktop Window-Level Top-Right Close Button (Exact match to EMI Detail Page) */}
      <header className="hidden lg:flex w-full sticky top-0 z-30 min-h-20 px-8 items-center justify-end pointer-events-none select-none animate-popup-enter">
        <button
          type="button"
          onClick={() => goBack({ fallback: "/documents" })}
          aria-label="Close popup and return to previous page"
          title="Close (Esc)"
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-slate-500 hover:text-[#451A03] shadow-[0_4px_16px_-4px_rgba(120,53,15,0.08)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-amber-200"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      <div className="relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-8 space-y-3.5 sm:space-y-5 overflow-x-clip select-none">
        {/* 1. Minimalist Top Bar (Matches EmiDetailTopBar) */}
        <DocumentDetailTopBar
          vaultLabel={vaultLabel}
          isFamilyShared={doc.ownership_type === "family_shared"}
          canEdit={Boolean(doc.can_edit)}
          isArchived={doc.status === "archived"}
          hasFile={Boolean(activeFile)}
          isDownloading={downloading}
          isCopyingLink={copyingLink}
          linkCopied={linkCopied}
          isSharing={false}
          isArchiving={isArchiving}
          onBack={() => goBack({ fallback: "/documents" })}
          onQuickView={() =>
            setQuickViewState({
              files: currentFiles,
              initialFileId: heroCoverFile?.id ?? currentFiles[0]?.id ?? null,
            })
          }
          onEdit={() => router.push(`/documents/new?edit=${doc.id}`)}
          onDownload={() => handleOpenPackModal("download")}
          onCopyLink={handleCopyLink}
          onShare={() => handleOpenPackModal("share")}
          onOpenRenew={() => setUploadSheetMode("replace")}
          onToggleArchive={handleArchiveRestore}
          onDelete={() => setIsDeleteOpen(true)}
        />

        {/* 2. Hero Summary Card (Locked to primary/cropped cover thumbnail — never changes on preview tab switch) */}
        <DocumentDetailHeroCard
          doc={doc}
          activeFile={heroCoverFile}
          isBlurred={isPrivacyBlurred}
          revealNumber={revealNumber}
          copiedField={copiedField}
          onToggleReveal={() => setRevealNumber((v) => !v)}
          onCopy={handleCopy}
          onQuickView={
            currentFiles.length > 0
              ? () =>
                  setQuickViewState({
                    files: currentFiles,
                    initialFileId: heroCoverFile?.id ?? currentFiles[0]?.id ?? null,
                  })
              : undefined
          }
        />

        {/* 3. Swipeable KPI Strip / Desktop 4-Col Grid (Matches LoanKpiCardsRow) */}
        <DocumentKpiCardsRow
          doc={doc}
          activeFilesCount={currentFiles.length}
          archivedFilesCount={archivedFiles.length}
        />

        {/* 4. Unified 2-Tab Card: Document Papers / Details (Garage Uniformity + Contextual Docked Renewal Bar) */}
        <DocumentDetailTabsCard
          doc={doc}
          heroCoverFile={heroCoverFile}
          currentFiles={currentFiles}
          archivedFiles={archivedFiles}
          isBlurred={isPrivacyBlurred}
          revealNumber={revealNumber}
          copiedField={copiedField}
          isUploading={isUploadingFiles}
          onSelectFile={setSelectedFileId}
          onToggleReveal={() => setRevealNumber((v) => !v)}
          onCopy={handleCopy}
          onDownload={() => handleOpenPackModal("download")}
          onDownloadFile={handleDownloadSingleFile}
          onShare={() => handleOpenPackModal("share")}
          onOpenManage={() => {
            if (currentFiles.length === 0) {
              setUploadSheetMode("append");
            } else {
              setIsManageOpen(true);
            }
          }}
          onOpenRenew={() => setUploadSheetMode("replace")}
          onRevokeShareLink={handleRevokeShareLink}
          onOpenQuickView={(fileId, isArchived) => {
            const targetFiles = isArchived ? archivedFiles : currentFiles;
            if (targetFiles.length === 0) return;
            setQuickViewState({
              files: targetFiles,
              initialFileId: fileId ?? heroCoverFile?.id ?? targetFiles[0]?.id ?? null,
            });
          }}
        />
      </div>

      {/* Unified Focused Download / Share Sheet (Matches Documents Main Page 1:1) */}
      {packModalAction && (
        <DocumentShareDownloadModal
          doc={doc}
          action={packModalAction}
          isBlurred={isPrivacyBlurred}
          onClose={() => setPackModalAction(null)}
          onCompleted={() => loadDoc(true, true)}
        />
      )}

      {/* Warm Amber Manage Document Papers Bottom Sheet (1:1 My Garage Parity) */}
      {isManageOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#451A03]/45 backdrop-blur-xs"
          onClick={() => setIsManageOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-[26px] sm:rounded-[24px] border border-[#F8DFB1] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 pb-[max(env(safe-area-inset-bottom,0px),0.5rem)] sm:pb-0"
          >
            {/* Mobile drag handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[#FFFBF5]">
              <span className="w-10 h-1 rounded-full bg-[#451A03]/15" />
            </div>

            <div className="px-4 py-3 sm:py-3.5 bg-[#FFFBF5] border-b border-amber-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-black text-[#451A03] truncate">
                  {doc.preset_type && doc.preset_type !== "custom"
                    ? getPresetMeta(doc.preset_type).label
                    : doc.title}
                </h3>
                <p className="text-[10.5px] font-semibold text-[#9A6B4C] mt-0.5">
                  {currentFiles.length} attached file{currentFiles.length === 1 ? "" : "s"} • Add multiple photos or PDFs
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsManageOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-[#451A03] border border-white shadow-2xs flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2 max-h-[50vh] overflow-y-auto">
              {currentFiles.length === 0 ? (
                <p className="text-xs font-semibold text-[#9A6B4C] text-center py-6">
                  No pages attached yet. Add photos or PDFs below.
                </p>
              ) : (
                currentFiles.map((file, idx) => {
                  const roleLabel = getManageFileLabel(file, idx, currentFiles);
                  return (
                    <div
                      key={file.id}
                      className="px-3 py-2.5 rounded-2xl bg-[#FFFBF5] border border-[#F8DFB1]/90 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            setQuickViewState({
                              files: currentFiles,
                              initialFileId: file.id,
                            });
                          }}
                          className="w-10 h-10 rounded-xl overflow-hidden border border-[#F6D794] bg-white shrink-0 cursor-pointer active:scale-95 transition-transform"
                        >
                          <EncryptedThumbnail
                            documentId={doc.id}
                            file={file}
                            presetType={doc.preset_type}
                            title={roleLabel}
                            isBlurred={isPrivacyBlurred}
                            showPdfTag={false}
                            className="w-full h-full"
                          />
                        </button>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-extrabold text-[#451A03] truncate">
                            {roleLabel}
                          </p>
                          <p className="text-[10px] font-semibold text-[#9A6B4C] truncate">
                            {file.original_filename ||
                              (file.mime_type?.includes("pdf") ? "PDF file" : "Image file")}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setQuickViewState({
                              files: currentFiles,
                              initialFileId: file.id,
                            });
                          }}
                          title="View"
                          className="w-8 h-8 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F8DFB1] text-[#9A3412] flex items-center justify-center cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteFileTarget({ file, label: roleLabel })}
                          title="Remove this file"
                          className="w-8 h-8 rounded-full bg-white hover:bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 pt-3 bg-[#FFFBF5] border-t border-amber-100 space-y-2">
              <button
                type="button"
                disabled={isUploadingFiles}
                onClick={() => {
                  setIsManageOpen(false);
                  setUploadSheetMode("append");
                }}
                className="w-full h-10 rounded-full btn-gradient-amber text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-[0.99] disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add More Pages (Photos / PDFs)</span>
              </button>
              {currentFiles.length > 0 && (
                <button
                  type="button"
                  disabled={isUploadingFiles}
                  onClick={() => {
                    setIsManageOpen(false);
                    setUploadSheetMode("replace");
                  }}
                  className="w-full h-9 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F6D794] text-[#9A3412] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                >
                  <Upload className="w-3 h-3" />
                  <span>Replace All with Renewed Copy</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Unified Camera | Images/PDF | Add from a Link Upload Sheet */}
      {uploadSheetMode && (
        <DocumentPaperUploadSheet
          isOpen={true}
          mode={uploadSheetMode}
          docTitle={doc.title}
          isBusy={isUploadingFiles}
          onClose={() => setUploadSheetMode(null)}
          onFilesReady={(files) => handleFilesSubmitted(files, uploadSheetMode)}
        />
      )}

      {/* Smart Fallback Date Confirmation — Unified MyVello Cream Sheet + Grouped Amber CustomDatePicker */}
      {fallbackDatePrompt && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#451A03]/45 backdrop-blur-xs select-none animate-popup-backdrop"
          onClick={() => !isSavingFallbackDates && setFallbackDatePrompt(null)}
        >
          <form
            onSubmit={handleSaveFallbackDates}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full sm:max-w-md bg-[#FFF8F1] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-amber-200/70 shadow-2xl overflow-hidden p-5 sm:p-6 pt-3 sm:pt-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 animate-sheet-up sm:animate-popup-enter"
          >
            {/* Mobile Drag Handle */}
            <div className="w-10 h-1 rounded-full bg-[#451A03]/15 mx-auto sm:hidden" />

            {/* Header: Warm Amber Calendar Icon + Title/Subtitle + Standard Box Close Button */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-[14px] bg-amber-50 border border-amber-200/80 flex items-center justify-center text-[#EA580C] shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-[#451A03] leading-snug">
                    Confirm New Dates
                  </h3>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-[#9A6B4C] leading-snug">
                    AI couldn&apos;t detect the new expiry date automatically
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isSavingFallbackDates}
                onClick={() => setFallbackDatePrompt(null)}
                aria-label="Close"
                className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-[#451A03] border border-white shadow-2xs flex items-center justify-center cursor-pointer active:scale-95 transition-all shrink-0 disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Inner White Grouped Card with Standard Warm-Amber CustomDatePicker */}
            <div className="bg-white rounded-[20px] border border-[#FDE68A] shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)] divide-y divide-[#FEF3C7]">
              <CustomDatePicker
                variant="grouped"
                theme="amber"
                label={getPresetMeta(doc.preset_type).issueDateLabel || "Issue Date"}
                value={fallbackDatePrompt.issueDate}
                onChange={(val) =>
                  setFallbackDatePrompt((prev) =>
                    prev ? { ...prev, issueDate: val } : null
                  )
                }
                placeholder="Select date"
              />
              <CustomDatePicker
                variant="grouped"
                theme="amber"
                label={
                  doc.validity_mode === "periodic_update"
                    ? getPresetMeta(doc.preset_type).renewalDateLabel || "Next Renewal Date"
                    : getPresetMeta(doc.preset_type).expiryDateLabel || "New Expiry Date"
                }
                value={fallbackDatePrompt.expiryDate}
                onChange={(val) =>
                  setFallbackDatePrompt((prev) =>
                    prev ? { ...prev, expiryDate: val } : null
                  )
                }
                placeholder="Select new date"
              />
            </div>

            {/* Footer Action Pills */}
            <div className="flex items-center gap-2.5 pt-0.5">
              <button
                type="button"
                disabled={isSavingFallbackDates}
                onClick={() => setFallbackDatePrompt(null)}
                className="flex-1 h-11 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F8DFB1] text-[#78350F] text-xs sm:text-sm font-extrabold cursor-pointer transition-colors active:scale-[0.98] disabled:opacity-50"
              >
                Skip for now
              </button>
              <button
                type="submit"
                disabled={
                  isSavingFallbackDates ||
                  (!fallbackDatePrompt.expiryDate && !fallbackDatePrompt.issueDate)
                }
                className="flex-1 h-11 rounded-full btn-gradient-amber text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {isSavingFallbackDates ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span>Save Dates</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Document Type Mismatch Warning Sheet (Garage Parity — prevents overwriting e.g. Passport with DL/RC) */}
      {renewMismatch && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#451A03]/45 backdrop-blur-xs select-none animate-popup-backdrop"
          onClick={() => !isUploadingFiles && setRenewMismatch(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full sm:max-w-md bg-[#FFF8F1] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-amber-200/70 shadow-2xl overflow-hidden p-5 sm:p-6 pt-3 sm:pt-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 animate-sheet-up sm:animate-popup-enter"
          >
            <div className="w-10 h-1 rounded-full bg-[#451A03]/15 mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-[14px] bg-amber-50 border border-amber-200/80 flex items-center justify-center text-[#EA580C] shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-[#451A03] leading-snug">
                    Different Document Detected
                  </h3>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-[#9A6B4C] leading-snug">
                    This looks like{" "}
                    <strong className="text-[#451A03]">
                      {getPresetMeta(renewMismatch.detectedPreset).label}
                    </strong>
                    , not{" "}
                    <strong className="text-[#451A03]">
                      {getPresetMeta(doc.preset_type).label}
                    </strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isUploadingFiles}
                onClick={() => setRenewMismatch(null)}
                aria-label="Close"
                className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-[#451A03] border border-white shadow-2xs flex items-center justify-center cursor-pointer active:scale-95 transition-all shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white rounded-[18px] border border-[#F8DFB1] p-3.5 text-xs font-medium text-[#78350F] leading-relaxed">
              Uploading anyway will archive your old files and save this copy without overwriting your existing{" "}
              <strong className="font-bold text-[#451A03]">{doc.title}</strong> details.
            </div>

            <div className="flex items-center gap-2.5 pt-0.5">
              <button
                type="button"
                disabled={isUploadingFiles}
                onClick={() => setRenewMismatch(null)}
                className="flex-1 h-11 rounded-full bg-white hover:bg-[#FFF3DC] border border-[#F8DFB1] text-[#78350F] text-xs sm:text-sm font-extrabold cursor-pointer transition-colors active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUploadingFiles}
                onClick={async () => {
                  const pending = renewMismatch;
                  setRenewMismatch(null);
                  setIsUploadingFiles(true);
                  try {
                    await commitRenewalUpload(
                      pending.files,
                      pending.thumbnails,
                      pending.fileRoles
                    );
                  } catch {
                    showToast("Failed to save renewed copy");
                  } finally {
                    setIsUploadingFiles(false);
                  }
                }}
                className="flex-1 h-11 rounded-full btn-gradient-amber text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all active:scale-[0.98]"
              >
                <Upload className="w-4 h-4" />
                <span>Save Anyway</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Single File Remove Confirmation (Unified MyVello Standard) */}
      <DeleteConfirmationModal
        isOpen={Boolean(deleteFileTarget)}
        onClose={() => setDeleteFileTarget(null)}
        onConfirm={handleConfirmDeleteFile}
        theme="amber"
        title="Remove Page?"
        description={
          <>
            Remove <strong className="text-[#451A03] font-bold">{deleteFileTarget?.label}</strong>{" "}
            from this document? This permanently deletes the encrypted file.
          </>
        }
        confirmLabel="Yes, Remove Page"
        isDeleting={isDeletingFile}
      />

      {/* Delete Confirmation Modal (Unified MyVello Standard) */}
      <DeleteConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        theme="amber"
        title="Delete Document?"
        description={
          <>
            Deleting <strong className="text-[#451A03] font-bold">{doc.title}</strong>{" "}
            permanently removes all encrypted files, archived versions, and active share
            links for this document.
          </>
        }
        confirmLabel="Yes, Delete Document"
        isDeleting={isDeleting}
      />

      {quickViewState && (
        <DocumentQuickViewer
          document={doc}
          files={quickViewState.files}
          initialFileId={quickViewState.initialFileId}
          onClose={() => setQuickViewState(null)}
        />
      )}
    </DashboardLayout>
  );
}
