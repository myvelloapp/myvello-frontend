"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { AiScanProgressBar } from "@/components/common/AiScanProgressBar";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock, AlertTriangle, AlertCircle, Lock, Crop } from "lucide-react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Upload,
  Camera,
  Link2,
  Sparkles,
  Plus,
  Trash2,
  FileText,
  ExternalLink,
  Loader2,
  X,
  RefreshCw,
  Image as ImageIcon,
  CheckCircle2,
  ShieldCheck,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DocumentCropModal } from "@/components/documents/DocumentCropModal";
import {
  EncryptedThumbnail,
  PresetGlyph,
  setEncryptedThumbnailCache,
} from "@/components/documents/EncryptedThumbnail";
import { NewDocumentSkeleton } from "@/components/documents/NewDocumentSkeleton";
import { CustomDatePicker } from "@/components/ui/CustomDatePicker";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { ReminderTimePickerPanel } from "@/components/common/ReminderTimePickerPanel";
import { MyVelloSuccessOverlay } from "@/components/common/MyVelloSuccessOverlay";
import { DeleteConfirmationModal } from "@/components/common/DeleteConfirmationModal";
import { CreateGroupModal } from "@/components/groups/CreateJoinGroupModals";
import { setQuickCache } from "@/lib/quickSync";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useAppNavigation } from "@/context/NavigationContext";
import { documentService } from "@/services/documentService";
import { familyService, type FamilySummary } from "@/services/familyService";
import {
  addYearsToYmd,
  DOCUMENT_FIELD_SCHEMAS,
  DOCUMENT_PRESETS,
  DOCUMENT_PRESET_LIST,
  formatDocumentDate,
  formatFileSize,
  maskDocumentNumber,
  type DocumentFieldSchema,
} from "@/lib/documents/presets";
import {
  generateDocumentThumbnail,
  isPdfDocumentFile,
  validateDocumentFile,
} from "@/lib/documents/documentThumbnail";
import {
  detectDocumentFromText,
  detectDocumentSmart,
  type DocumentDetectionResult,
} from "@/lib/documents/documentClassifier";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import {
  GROUP_FEATURE_CONFIG,
  mergeGroupFeature,
  normalizeGroupFeatures,
  splitFamiliesByFeature,
} from "@/lib/groupFeatures";
import type {
  DocumentCategory,
  DocumentCustomDate,
  DocumentFileMeta,
  DocumentMetadataField,
  DocumentPresetType,
  DocumentValidityMode,
} from "@/types/document";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

const CameraScannerModal = dynamic(
  () => import("@/components/capture/CameraScannerModal").then((mod) => mod.CameraScannerModal),
  { ssr: false }
);

interface StagedFile {
  id: string;
  file: File;
  thumbnailFile: File | null;
  previewDataUrl: string | null;
  objectUrl: string;
  pageCount: number;
  role: "primary" | "front" | "back" | "supporting";
}

type CropTarget =
  | { kind: "staged"; id: string; src: string; name: string }
  | { kind: "existing"; fileId: number; src: string; name: string };

const DOC_FILE_ROLE_OPTIONS: {
  value: "primary" | "front" | "back" | "supporting";
  label: string;
}[] = [
  { value: "primary", label: "Main" },
  { value: "front", label: "Front" },
  { value: "back", label: "Back" },
  { value: "supporting", label: "Extra Page" },
];

const existingFullImageUrlCache = new Map<string, string>();

/**
 * Loads the FULL UNCROPPED original image (`/content`) for an existing vault file
 * so Vault Attachments always show the complete original photo (never the cropped card cover).
 */
function ExistingFullImageThumb({
  documentId,
  file,
  presetType,
}: {
  documentId: number | null;
  file: DocumentFileMeta;
  presetType: DocumentPresetType;
}) {
  const isPdf = file.mime_type === "application/pdf";
  const cacheKey = documentId ? `${documentId}:${file.id}` : "";
  const [src, setSrc] = useState<string | null>(() =>
    !isPdf && cacheKey ? existingFullImageUrlCache.get(cacheKey) ?? null : null
  );
  const [loading, setLoading] = useState<boolean>(
    () => !isPdf && Boolean(documentId) && !(cacheKey && existingFullImageUrlCache.has(cacheKey))
  );

  useEffect(() => {
    let active = true;
    if (isPdf || !documentId) {
      setLoading(false);
      return;
    }
    const cached = existingFullImageUrlCache.get(cacheKey);
    if (cached) {
      setSrc(cached);
      setLoading(false);
      return;
    }
    setLoading(true);
    documentService
      .fetchFileBlob(documentId, file.id, false)
      .then((blob) => {
        if (!active) return;
        const url = URL.createObjectURL(blob);
        existingFullImageUrlCache.set(cacheKey, url);
        setSrc(url);
      })
      .catch(() => {
        // Fallback to preset icon below
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [documentId, file.id, isPdf, cacheKey]);

  if (isPdf) {
    return (
      <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#FDE68A] bg-[#FFF8EB] shrink-0 flex items-center justify-center relative">
        <FileText className="w-6 h-6 text-[#C2410C]" />
        <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#451A03]/85 text-white text-[8px] font-black leading-tight">
          PDF{file.page_count > 1 ? ` ${file.page_count}p` : ""}
        </span>
      </div>
    );
  }

  return (
    <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#FDE68A] bg-[#FFF8EB] shrink-0 flex items-center justify-center relative">
      {loading ? (
        <div className="w-full h-full bg-gradient-to-br from-[#FFFDF8] via-[#FFF3DC] to-[#FFE7C2] animate-pulse" />
      ) : src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={file.original_filename}
          className="w-full h-full object-cover"
        />
      ) : (
        <PresetGlyph presetType={presetType} className="w-5 h-5 text-[#C2410C]/80" />
      )}
    </div>
  );
}

const REMINDER_DAY_OPTIONS = [
  { days: 180, label: "6 Months" },
  { days: 90, label: "90 Days" },
  { days: 60, label: "60 Days" },
  { days: 30, label: "30 Days" },
  { days: 15, label: "15 Days" },
  { days: 7, label: "7 Days" },
  { days: 1, label: "1 Day" },
  { days: 0, label: "Due Date" },
];

const WIZARD_STEPS = [
  { id: 1 as const, title: "Document Upload" },
  { id: 2 as const, title: "Auto Update Data" },
  { id: 3 as const, title: "Schedule & Alerts" },
];

function base64ToFile(base64: string, filename: string, mimeType: string): File {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], filename, { type: mimeType, lastModified: Date.now() });
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function DocumentFormWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editIdParam = searchParams.get("edit");
  const editId = editIdParam ? Number(editIdParam) : null;
  const isEditMode = Boolean(editId && !Number.isNaN(editId) && editId > 0);
  const backHref = isEditMode ? `/documents/${editId}` : "/documents";

  const { user, isLoading: isAuthLoading } = useAuth();
  const {
    families: allFamilies,
    isLoading: isWorkspaceLoading,
    refreshWorkspaces,
    switchWorkspace,
  } = useWorkspace();
  const { showToast } = useToast();
  const { goBack } = useAppNavigation();

  const { scoped: docFamilies, enableableOther: otherOwnedFamilies } = useMemo(
    () => splitFamiliesByFeature(allFamilies, "document"),
    [allFamilies]
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const documentTypeMenuRef = useRef<HTMLDivElement>(null);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const reminderTimeRef = useRef<HTMLDivElement>(null);
  const stagedFilesRef = useRef<StagedFile[]>([]);

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(() => {
    const s = parseInt(searchParams.get("step") || "", 10);
    return s === 2 || s === 3 ? s : 1;
  });
  const [isPopupExiting, setIsPopupExiting] = useState(false);

  // Step 1: Upload / Camera / Add from Link State
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [existingFiles, setExistingFiles] = useState<DocumentFileMeta[]>([]);
  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState(false);
  const [isLinkDrawerOpen, setIsLinkDrawerOpen] = useState(false);
  const [linkInput, setLinkInput] = useState("");
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [linkWebMeta, setLinkWebMeta] = useState<{ title?: string; description?: string } | null>(
    null
  );
  const [isFetchingLink, setIsFetchingLink] = useState(false);
  const [linkFetchError, setLinkFetchError] = useState<string | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [detectionResult, setDetectionResult] = useState<DocumentDetectionResult | null>(null);
  const [mixedConflict, setMixedConflict] = useState<{
    reason: string;
    lastAddedIds: string[];
    perFilePresets: string[];
  } | null>(null);

  // Preview & Crop Modals
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewSource, setPreviewSource] = useState<"staged" | "existing">("staged");
  const [previewSelectedIdx, setPreviewSelectedIdx] = useState(0);
  const [editPreviewBlobUrl, setEditPreviewBlobUrl] = useState<string | null>(null);
  const [isLoadingEditPreview, setIsLoadingEditPreview] = useState(false);
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);
  const [isPreparingCrop, setIsPreparingCrop] = useState(false);
  const [existingThumbOverrides, setExistingThumbOverrides] = useState<Record<number, string>>({});
  const [thumbCacheBust, setThumbCacheBust] = useState(0);
  const [deletingExistingFileId, setDeletingExistingFileId] = useState<number | null>(null);
  const [confirmDeleteExistingFile, setConfirmDeleteExistingFile] = useState<DocumentFileMeta | null>(null);
  const [updatingRoleFileId, setUpdatingRoleFileId] = useState<number | null>(null);

  // Step 2: Auto Updated Data (Document Type + Dynamic Schema Fields)
  const [presetType, setPresetType] = useState<DocumentPresetType>("aadhaar");
  const [hasSelectedPreset, setHasSelectedPreset] = useState(isEditMode);
  const [category, setCategory] = useState<DocumentCategory>("identity");
  const [title, setTitle] = useState("");
  const [holderName, setHolderName] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [issuingAuthority, setIssuingAuthority] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [physicalLocation, setPhysicalLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [metadataValues, setMetadataValues] = useState<Record<string, string>>({});
  const [extraFields, setExtraFields] = useState<DocumentMetadataField[]>([]);
  const [isDocumentTypeOpen, setIsDocumentTypeOpen] = useState(false);
  const [showAllSchemaFields, setShowAllSchemaFields] = useState(false);

  // Step 3: Schedule & Alerts + Share With
  const [expiryDate, setExpiryDate] = useState("");
  const [nextRenewalDate, setNextRenewalDate] = useState("");
  const [customDates, setCustomDates] = useState<DocumentCustomDate[]>([]);

  const [ownershipType, setOwnershipType] = useState<"personal" | "family_shared">("personal");
  const [familyId, setFamilyId] = useState<number | null>(null);
  const [hasSelectedVault, setHasSelectedVault] = useState(true);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [showOtherGroups, setShowOtherGroups] = useState(false);
  const [enablingFamilyId, setEnablingFamilyId] = useState<number | null>(null);
  const [groupActionError, setGroupActionError] = useState<string | null>(null);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);

  const userDefaultReminderTime = useMemo(
    () =>
      normalizeReminderTime(user?.notification_preferences?.default_reminder_time) ||
      DEFAULT_REMINDER_TIME,
    [user?.notification_preferences?.default_reminder_time]
  );
  const [reminderDays, setReminderDays] = useState<number[]>([60, 30, 15, 7, 1, 0]);
  const [reminderTime, setReminderTime] = useState<string>(DEFAULT_REMINDER_TIME);
  const [isUsingDefaultReminderTime, setIsUsingDefaultReminderTime] = useState(!isEditMode);
  const [isReminderTimeOpen, setIsReminderTimeOpen] = useState(false);

  // Loading & Submission State
  const [loadedEditId, setLoadedEditId] = useState<number | null>(null);
  const isLoadingEdit = Boolean(isEditMode && editId && loadedEditId !== editId);
  const [editLoadError, setEditLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successOverlay, setSuccessOverlay] = useState<{
    title: string;
    masked: string;
    isEdit: boolean;
    redirectTo: string;
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [allowDuplicateAnyway, setAllowDuplicateAnyway] = useState(false);
  const [duplicateDocumentMatch, setDuplicateDocumentMatch] = useState<{
    match_reason: string;
    existing_document: {
      id: number;
      title: string;
      holder_name?: string | null;
      preset_type: string;
      document_number_masked?: string | null;
      expiry_date?: string | null;
    };
  } | null>(null);

  // Server-side debounced duplicate check (compares encrypted ID numbers securely inside backend)
  useEffect(() => {
    if (isEditMode) {
      setDuplicateDocumentMatch(null);
      return;
    }
    const cleanNo = documentNumber.trim();
    const cleanHolder = holderName.trim();
    const cleanTitle = title.trim();
    if (cleanNo.length < 4 && cleanHolder.length < 3 && cleanTitle.length < 3) {
      setDuplicateDocumentMatch(null);
      return;
    }

    const timer = setTimeout(() => {
      documentService
        .checkDuplicate({
          preset_type: presetType,
          document_number: cleanNo || undefined,
          holder_name: cleanHolder || undefined,
          title: cleanTitle || undefined,
        })
        .then((res) => {
          setDuplicateDocumentMatch(res.duplicate && res.data ? res.data : null);
        })
        .catch(() => {
          // Non-blocking: backend store() still enforces 409 duplicate protection
        });
    }, 400);

    return () => clearTimeout(timer);
  }, [isEditMode, presetType, documentNumber, holderName, title]);

  const isColdLoading = (isAuthLoading || isWorkspaceLoading) && !user;

  useEffect(() => {
    stagedFilesRef.current = stagedFiles;
  }, [stagedFiles]);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      stagedFilesRef.current.forEach((f) => {
        try {
          URL.revokeObjectURL(f.objectUrl);
        } catch {
          // ignore
        }
      });
    };
  }, []);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleClosePopup = useCallback(() => {
    if (isPopupExiting) return;
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      goBack({ fallback: backHref });
      return;
    }
    setIsPopupExiting(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("myvello:popup_closing"));
    }
    setTimeout(() => {
      goBack({ fallback: backHref });
    }, 200);
  }, [isPopupExiting, goBack, backHref]);

  // Outside click handlers
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (documentTypeMenuRef.current && !documentTypeMenuRef.current.contains(target)) {
        setIsDocumentTypeOpen(false);
      }
      if (shareMenuRef.current && !shareMenuRef.current.contains(target)) {
        setIsShareMenuOpen(false);
        setShowOtherGroups(false);
      }
      if (reminderTimeRef.current && !reminderTimeRef.current.contains(target)) {
        setIsReminderTimeOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Escape key handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (cropTarget) return;
        if (isPreviewModalOpen) {
          setIsPreviewModalOpen(false);
          return;
        }
        if (isDocumentTypeOpen) {
          setIsDocumentTypeOpen(false);
          return;
        }
        if (isShareMenuOpen) {
          setIsShareMenuOpen(false);
          setShowOtherGroups(false);
          return;
        }
        if (isReminderTimeOpen) {
          setIsReminderTimeOpen(false);
          return;
        }
        if (!isCameraScannerOpen && !isCreateGroupOpen) {
          handleClosePopup();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    cropTarget,
    isPreviewModalOpen,
    isDocumentTypeOpen,
    isShareMenuOpen,
    isReminderTimeOpen,
    isCameraScannerOpen,
    isCreateGroupOpen,
    handleClosePopup,
  ]);

  // Load existing document when editing
  useEffect(() => {
    if (!isEditMode || !editId) return;
    let mounted = true;
    documentService
      .getDocument(editId)
      .then((doc) => {
        if (!mounted) return;
        setPresetType(doc.preset_type);
        setCategory(doc.category);
        setTitle(doc.title);
        setHolderName(doc.holder_name || "");
        setDocumentNumber(doc.document_number || "");
        setIssuingAuthority(doc.issuing_authority || "");
        setPhysicalLocation(doc.physical_location || "");
        setNotes(doc.notes || "");
        setSourceUrl(doc.source_url || null);
        const rawExisting = (doc.files || doc.all_files || []).filter(
          (f) => f.is_current !== false
        );
        const roleRank = (role: DocumentFileMeta["file_role"]) => {
          if (role === "primary" || role === "front") return 0;
          if (role === "back") return 1;
          if (role === "supporting") return 2;
          return 3;
        };
        setExistingFiles(
          [...rawExisting].sort(
            (a, b) => roleRank(a.file_role) - roleRank(b.file_role) || a.id - b.id
          )
        );
        setOwnershipType(doc.ownership_type);
        setFamilyId(doc.family_id ?? null);
        setHasSelectedVault(true);
        setIssueDate(doc.issue_date || "");
        setExpiryDate(doc.expiry_date || "");
        setNextRenewalDate(doc.next_renewal_date || "");
        setCustomDates(doc.custom_dates || []);

        const schemaKeys = new Set(
          (DOCUMENT_FIELD_SCHEMAS[doc.preset_type] || []).map((f) => f.key)
        );
        const mappedMeta: Record<string, string> = {};
        const extras: DocumentMetadataField[] = [];
        for (const item of doc.metadata || []) {
          if (schemaKeys.has(item.key)) {
            mappedMeta[item.key] = item.value;
          } else {
            extras.push(item);
          }
        }
        setMetadataValues(mappedMeta);
        setExtraFields(extras);

        const days = doc.reminder_enabled
          ? doc.reminder_days_before?.length
            ? doc.reminder_days_before
            : [60, 30, 15, 7, 1, 0]
          : [];
        setReminderDays(days);

        const storedTime = normalizeReminderTime(doc.reminder_time);
        setIsUsingDefaultReminderTime(!storedTime);
        setReminderTime(storedTime || userDefaultReminderTime);
      })
      .catch(() => {
        if (mounted) setEditLoadError("Unable to load document details for editing.");
      })
      .finally(() => {
        if (mounted) setLoadedEditId(editId);
      });
    return () => {
      mounted = false;
    };
  }, [isEditMode, editId, userDefaultReminderTime]);

  const loadEditPreviewForIdx = useCallback(
    (idx: number) => {
      if (!isEditMode || !editId) return;
      const targetFile = existingFiles[idx] || existingFiles[0];
      if (!targetFile) return;

      const cacheKey = `${editId}:${targetFile.id}`;
      const cachedFull = existingFullImageUrlCache.get(cacheKey);
      if (cachedFull && targetFile.mime_type !== "application/pdf") {
        setEditPreviewBlobUrl(cachedFull);
        setIsLoadingEditPreview(false);
        return;
      }

      setIsLoadingEditPreview(true);
      setEditPreviewBlobUrl(null);
      documentService
        .fetchFileBlob(editId, targetFile.id, false)
        .then((blob) => {
          const url = URL.createObjectURL(blob);
          if (targetFile.mime_type !== "application/pdf") {
            existingFullImageUrlCache.set(cacheKey, url);
          }
          setEditPreviewBlobUrl(url);
        })
        .catch(() => {
          setEditPreviewBlobUrl(null);
        })
        .finally(() => {
          setIsLoadingEditPreview(false);
        });
    },
    [isEditMode, editId, existingFiles]
  );

  const openPreviewModal = useCallback(
    (idx = 0, source?: "staged" | "existing") => {
      const resolvedSource =
        source ?? (stagedFiles.length > 0 ? "staged" : "existing");
      setPreviewSource(resolvedSource);
      setPreviewSelectedIdx(idx);
      setIsPreviewModalOpen(true);
      if (resolvedSource === "existing") {
        loadEditPreviewForIdx(idx);
      }
    },
    [stagedFiles.length, loadEditPreviewForIdx]
  );

  const applyPresetDefaults = useCallback(
    (nextPreset: DocumentPresetType, keepExistingTitle = false) => {
      const meta = DOCUMENT_PRESETS[nextPreset];
      setPresetType(nextPreset);
      setHasSelectedPreset(true);
      setCategory(meta.category);
      setReminderDays(meta.defaultReminderDays);
      if (!keepExistingTitle) {
        setTitle(nextPreset === "custom" ? "" : meta.label);
      }
      if (nextPreset !== "custom") {
        setIssuingAuthority(meta.defaultIssuingAuthority);
      }
    },
    []
  );

  const applyDetectionResult = useCallback(
    (result: DocumentDetectionResult, replacePreviousValues: boolean) => {
      setDetectionResult(result);
      if (replacePreviousValues) {
        setShowAllSchemaFields(false);
      }

      if (result.confidence >= 35 || replacePreviousValues) {
        applyPresetDefaults(result.presetType, !replacePreviousValues && Boolean(title));
        if (replacePreviousValues || !title) {
          setTitle(result.suggestedTitle);
        }
        if (result.suggestedAuthority && (replacePreviousValues || !issuingAuthority)) {
          setIssuingAuthority(result.suggestedAuthority);
        }
        if (result.extractedHolderName && (replacePreviousValues || !holderName)) {
          setHolderName(result.extractedHolderName);
        }
        if (result.extractedNumber && (replacePreviousValues || !documentNumber)) {
          setDocumentNumber(result.extractedNumber);
        }
        if (result.extractedIssueDate && (replacePreviousValues || !issueDate)) {
          setIssueDate(result.extractedIssueDate);
        }
        if (result.extractedExpiryDate && (replacePreviousValues || !expiryDate)) {
          setExpiryDate(result.extractedExpiryDate);
        }
        if (result.suggestedRenewalDate && (replacePreviousValues || !nextRenewalDate)) {
          setNextRenewalDate(result.suggestedRenewalDate);
        }
        if (Object.keys(result.extractedMetadata).length > 0) {
          setMetadataValues((prev) =>
            replacePreviousValues
              ? { ...result.extractedMetadata }
              : { ...result.extractedMetadata, ...prev }
          );
        }
        if (result.extraFields.length > 0) {
          setExtraFields((prev) =>
            replacePreviousValues || prev.length === 0 ? result.extraFields : prev
          );
        }
        if (!isEditMode && !hasSelectedVault) {
          setOwnershipType("personal");
          setFamilyId(null);
          setHasSelectedVault(true);
          clearError("vault");
        }
        clearError("title");
        clearError("holder_name");
      }
    },
    [
      applyPresetDefaults,
      title,
      issuingAuthority,
      holderName,
      documentNumber,
      issueDate,
      expiryDate,
      nextRenewalDate,
      isEditMode,
      hasSelectedVault,
    ]
  );

  const processIncomingFiles = async (incomingList: FileList | File[]) => {
    const incoming = Array.from(incomingList);
    if (incoming.length === 0) return;

    setScanError(null);
    setFormError(null);
    clearError("upload");

    const maxAllowed = isEditMode ? 8 : 5;
    const currentTotal = (isEditMode ? existingFiles.length : 0) + stagedFiles.length;
    if (currentTotal + incoming.length > maxAllowed) {
      setScanError(`Maximum ${maxAllowed} attachments allowed per document (10 MB each).`);
      return;
    }

    for (const file of incoming) {
      const validationError = validateDocumentFile(file);
      if (validationError) {
        setScanError(validationError);
        return;
      }
    }

    setIsScanning(true);
    setScanStatus("Generating encrypted preview thumbnails...");

    const hasPrimaryAlready =
      (isEditMode &&
        existingFiles.some(
          (f) => f.file_role === "primary" || f.file_role === "front"
        )) ||
      stagedFiles.some((s) => s.role === "primary" || s.role === "front");
    const hasBackAlready =
      (isEditMode && existingFiles.some((f) => f.file_role === "back")) ||
      stagedFiles.some((s) => s.role === "back");

    const newlyStaged: StagedFile[] = [];
    for (let idx = 0; idx < incoming.length; idx++) {
      const file = incoming[idx];
      const { thumbnailFile, previewDataUrl, pageCount } = await generateDocumentThumbnail(file);
      let assignedRole: StagedFile["role"] = "supporting";
      if (!hasPrimaryAlready && idx === 0) {
        assignedRole = "primary";
      } else if (
        !hasBackAlready &&
        ((hasPrimaryAlready && idx === 0) || (!hasPrimaryAlready && idx === 1))
      ) {
        assignedRole = "back";
      }
      newlyStaged.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        thumbnailFile,
        previewDataUrl,
        objectUrl: URL.createObjectURL(file),
        pageCount,
        role: assignedRole,
      });
    }

    const updatedFiles = [...stagedFiles, ...newlyStaged];
    setStagedFiles(updatedFiles);
    setMixedConflict(null);

    if (!isEditMode) {
      try {
        const result = await detectDocumentSmart(
          updatedFiles.map((s) => s.file),
          (msg) => setScanStatus(msg)
        );
        if (result.isMixedDocuments && updatedFiles.length > 1) {
          setMixedConflict({
            reason:
              result.conflictReason ||
              "Attached files appear to belong to different documents or holders.",
            lastAddedIds: newlyStaged.map((s) => s.id),
            perFilePresets: result.perFilePresets || [],
          });
          // Only apply metadata on the very first upload batch; never overwrite existing doc with mixed batch
          if (stagedFiles.length === 0) {
            applyDetectionResult(result, true);
          }
        } else {
          applyDetectionResult(result, stagedFiles.length === 0);
        }
      } catch {
        // User can still enter fields manually on Step 2
      }
    }

    setIsScanning(false);
    setScanStatus(null);
  };

  const handleKeepFirstDocument = () => {
    if (!mixedConflict) return;
    const dropSet = new Set(mixedConflict.lastAddedIds);
    setStagedFiles((prev) => {
      const removed = prev.filter((f) => dropSet.has(f.id));
      removed.forEach((f) => {
        try {
          URL.revokeObjectURL(f.objectUrl);
        } catch {
          // ignore
        }
      });
      const kept = prev.filter((f) => !dropSet.has(f.id));
      // If user dropped the entire batch (e.g. uploaded both mixed files together), keep only the first file
      return kept.length > 0 ? kept : prev.slice(0, 1);
    });
    setMixedConflict(null);
    showToast("Kept original document only");
  };

  const resetScannedFormState = useCallback(() => {
    setMixedConflict(null);
    setDetectionResult(null);
    setScanError(null);
    setScanStatus(null);
    setTitle("");
    setHolderName("");
    setDocumentNumber("");
    setIssuingAuthority("");
    setIssueDate("");
    setExpiryDate("");
    setNextRenewalDate("");
    setMetadataValues({});
    setExtraFields([]);
    setShowAllSchemaFields(false);
    setFormError(null);
    setErrors({});
    setDuplicateDocumentMatch(null);
    setAllowDuplicateAnyway(false);
    if (!isEditMode) {
      setHasSelectedPreset(false);
      setHasSelectedVault(false);
      setOwnershipType("personal");
      setFamilyId(null);
    }
  }, [isEditMode]);

  const handleReplaceWithNewDocument = () => {
    stagedFiles.forEach((f) => {
      try {
        URL.revokeObjectURL(f.objectUrl);
      } catch {
        // ignore
      }
    });
    setStagedFiles([]);
    resetScannedFormState();
    showToast("Cleared files — upload the new document");
  };

  const handleRescanAttachments = async () => {
    if (stagedFiles.length === 0 || isScanning) return;
    setIsScanning(true);
    setScanError(null);
    setScanStatus("Re-scanning document fields...");
    try {
      const result = await detectDocumentSmart(
        stagedFiles.map((s) => s.file),
        (msg) => setScanStatus(msg)
      );
      applyDetectionResult(result, true);
      showToast("Auto-updated fields from document");
    } catch {
      setScanError("Could not re-read text from the attachment.");
    } finally {
      setIsScanning(false);
      setScanStatus(null);
    }
  };

  const handleImportFromLink = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const raw = linkInput.trim();
    setLinkFetchError(null);
    clearError("upload");

    if (!raw || !isValidHttpUrl(raw)) {
      setLinkFetchError("Please enter a valid http:// or https:// document link.");
      return;
    }

    setIsFetchingLink(true);
    setScanError(null);
    try {
      const result = await documentService.importFromLink(raw);
      setSourceUrl(result.source_url);

      if (result.kind === "file") {
        const file = base64ToFile(result.base64, result.filename, result.mime_type);
        setLinkWebMeta(null);
        setIsLinkDrawerOpen(false);
        setLinkInput("");
        await processIncomingFiles([file]);
        showToast("Document fetched from link & auto-scanned!");
      } else {
        setLinkWebMeta({
          title: result.title || undefined,
          description: result.description || undefined,
        });
        const combinedText = [result.title, result.description, result.text_excerpt]
          .filter(Boolean)
          .join("\n");
        const detected = detectDocumentFromText(combinedText, result.title || raw);
        applyDetectionResult(detected, stagedFiles.length === 0);
        if (!title && result.title) {
          setTitle(result.title.slice(0, 140));
        }
        setIsLinkDrawerOpen(false);
        setLinkInput("");
        showToast("Link attached & metadata extracted");
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not fetch file from this link.";
      setLinkFetchError(msg);
    } finally {
      setIsFetchingLink(false);
    }
  };

  const handleAttachReferenceLinkOnly = () => {
    const raw = linkInput.trim();
    if (!raw || !isValidHttpUrl(raw)) {
      setLinkFetchError("Please enter a valid http:// or https:// URL first.");
      return;
    }
    setSourceUrl(raw);
    setLinkWebMeta({
      title: "Linked Document",
      description: "Saved as encrypted reference link",
    });
    if (!title) {
      try {
        const host = new URL(raw).hostname.replace(/^www\./, "");
        setTitle(`Document (${host})`);
      } catch {
        setTitle("Linked Document");
      }
    }
    setLinkFetchError(null);
    setIsLinkDrawerOpen(false);
    setLinkInput("");
    clearError("upload");
    showToast("Document link attached");
  };

  const handleRemoveStaged = (id: string) => {
    setStagedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        try {
          URL.revokeObjectURL(target.objectUrl);
        } catch {
          // ignore
        }
      }
      const next = prev.filter((item) => item.id !== id);
      if (previewSelectedIdx >= next.length) {
        setPreviewSelectedIdx(Math.max(0, next.length - 1));
      }
      if (next.length <= 1) {
        setMixedConflict(null);
      }
      if (next.length === 0 && !isEditMode && !sourceUrl) {
        queueMicrotask(() => resetScannedFormState());
      }
      return next;
    });
  };

  const handleOpenPrimaryCrop = async () => {
    if (isPreparingCrop) return;
    // Prefer first staged image (always crop from untouched full `objectUrl`)
    const stagedImg = stagedFiles.find((s) => !isPdfDocumentFile(s.file));
    if (stagedImg) {
      setCropTarget({
        kind: "staged",
        id: stagedImg.id,
        src: stagedImg.objectUrl,
        name: stagedImg.file.name,
      });
      return;
    }

    // Otherwise in Edit mode, crop from the FULL UNCROPPED original (`/content`) of the primary existing image
    const existingImg = existingFiles.find(
      (f) => f.mime_type && f.mime_type !== "application/pdf" && f.mime_type.startsWith("image/")
    );
    if (!isEditMode || !editId || !existingImg) return;

    const cacheKey = `${editId}:${existingImg.id}`;
    const cachedUrl = existingFullImageUrlCache.get(cacheKey);
    if (cachedUrl) {
      setCropTarget({
        kind: "existing",
        fileId: existingImg.id,
        src: cachedUrl,
        name: existingImg.original_filename,
      });
      return;
    }

    setIsPreparingCrop(true);
    try {
      const blob = await documentService.fetchFileBlob(editId, existingImg.id, false);
      const fullUrl = URL.createObjectURL(blob);
      existingFullImageUrlCache.set(cacheKey, fullUrl);
      setCropTarget({
        kind: "existing",
        fileId: existingImg.id,
        src: fullUrl,
        name: existingImg.original_filename,
      });
    } catch {
      showToast("Unable to load full photo for cropping");
    } finally {
      setIsPreparingCrop(false);
    }
  };

  const handleApplyCrop = async (croppedFile: File) => {
    if (!cropTarget) return;
    const { thumbnailFile, previewDataUrl } = await generateDocumentThumbnail(croppedFile);

    if (cropTarget.kind === "staged") {
      setStagedFiles((prev) =>
        prev.map((item) => {
          if (item.id !== cropTarget.id) return item;
          // Preserve the original uploaded file for full preview, download, and sharing;
          // apply the crop strictly to the thumbnail cover image.
          return {
            ...item,
            thumbnailFile,
            previewDataUrl,
          };
        })
      );
      setCropTarget(null);
      showToast("Thumbnail cropped — original file preserved");
      return;
    }

    // Edit mode existing file: upload cropped cover thumbnail only, leaving `/content` original untouched
    if (editId) {
      try {
        await documentService.updateFileThumbnail(
          editId,
          cropTarget.fileId,
          thumbnailFile || croppedFile
        );
        if (previewDataUrl) {
          setEncryptedThumbnailCache(editId, cropTarget.fileId, previewDataUrl);
          setExistingThumbOverrides((prev) => ({
            ...prev,
            [cropTarget.fileId]: previewDataUrl,
          }));
        } else {
          setEncryptedThumbnailCache(editId, cropTarget.fileId, null);
        }
        setThumbCacheBust((n) => n + 1);
        setCropTarget(null);
        showToast("Cover thumbnail updated — original file preserved");
      } catch {
        showToast("Could not save cropped thumbnail. Please try again.");
      }
    }
  };

  const toggleReminderDay = (day: number) => {
    setReminderDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => b - a)
    );
  };

  const handleAddCustomDate = () => {
    setCustomDates((prev) => [
      ...prev,
      {
        id: `cd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: "",
        date: "",
        reminder_enabled: true,
      },
    ]);
  };

  const handleAddExtraField = () => {
    setExtraFields((prev) => [
      ...prev,
      {
        key: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        label: "",
        value: "",
      },
    ]);
  };

  // Dynamic Field Read / Write Bridge
  const schemaFields = useMemo(
    () => DOCUMENT_FIELD_SCHEMAS[presetType] || DOCUMENT_FIELD_SCHEMAS.custom,
    [presetType]
  );

  const getFieldValue = (field: DocumentFieldSchema): string => {
    switch (field.target) {
      case "holder_name":
        return holderName;
      case "document_number":
        return documentNumber;
      case "issuing_authority":
        return issuingAuthority;
      case "issue_date":
        return issueDate;
      case "metadata":
      default:
        return metadataValues[field.key] || "";
    }
  };

  const setFieldValue = (field: DocumentFieldSchema, val: string) => {
    switch (field.target) {
      case "holder_name":
        setHolderName(val);
        clearError("holder_name");
        break;
      case "document_number":
        setDocumentNumber(val);
        break;
      case "issuing_authority":
        setIssuingAuthority(val);
        break;
      case "issue_date":
        setIssueDate(val);
        break;
      case "metadata":
      default:
        setMetadataValues((prev) => ({ ...prev, [field.key]: val }));
        break;
    }
  };

  const getAutoDetectedFieldValue = (field: DocumentFieldSchema): string => {
    if (!detectionResult) return "";
    switch (field.target) {
      case "holder_name":
        return detectionResult.extractedHolderName || "";
      case "document_number":
        return detectionResult.extractedNumber || "";
      case "issuing_authority":
        return detectionResult.suggestedAuthority || "";
      case "issue_date":
        return detectionResult.extractedIssueDate || "";
      case "metadata":
      default:
        return detectionResult.extractedMetadata[field.key] || "";
    }
  };

  const selectedFamily = useMemo((): FamilySummary | null => {
    if (!familyId) return null;
    return docFamilies.find((f) => f.id === familyId) || null;
  }, [docFamilies, familyId]);

  const validateStep = (step: 1 | 2 | 3): boolean => {
    const nextErrs: Record<string, string> = { ...errors };

    if (step === 1) {
      delete nextErrs.upload;
      if (!isEditMode && stagedFiles.length === 0 && !sourceUrl) {
        nextErrs.upload =
          "Upload an image or PDF, capture with camera, or attach a document link.";
      }
    } else if (step === 2) {
      delete nextErrs.title;
      delete nextErrs.holder_name;
      if (!title.trim()) {
        nextErrs.title = "Please enter a Document Title.";
      }
      if (!holderName.trim()) {
        nextErrs.holder_name = "Please enter the Document Holder name.";
      }
    } else if (step === 3) {
      delete nextErrs.vault;
      if (!hasSelectedVault) {
        nextErrs.vault = "Please select Personal Vault or a shared group.";
      } else if (ownershipType === "family_shared" && !familyId) {
        nextErrs.vault = "Please choose a Document Group or switch to Personal Vault.";
      }
    }

    setErrors(nextErrs);
    if (step === 1) return !nextErrs.upload;
    if (step === 2) return !nextErrs.title && !nextErrs.holder_name;
    return !nextErrs.vault;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep === 1) setCurrentStep(2);
      else if (currentStep === 2) setCurrentStep(3);
    }
  };

  const handlePrev = () => {
    if (currentStep === 3) setCurrentStep(2);
    else if (currentStep === 2) setCurrentStep(1);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setFormError(null);

    if (!validateStep(1)) {
      setCurrentStep(1);
      return;
    }
    if (!validateStep(2)) {
      setCurrentStep(2);
      return;
    }
    if (!validateStep(3)) {
      setCurrentStep(3);
      return;
    }

    if (!isEditMode && duplicateDocumentMatch && !allowDuplicateAnyway) {
      setFormError(
        `Duplicate prevented: '${duplicateDocumentMatch.existing_document.title}' is already stored in your vault. Check the box above to save as a separate copy anyway.`
      );
      return;
    }

    const cleanCustomDates = customDates.filter((c) => c.label.trim() && c.date);

    // Build clean encrypted metadata array preserving schema field labels + custom extra fields
    const collectedMetadata: DocumentMetadataField[] = [];
    for (const field of schemaFields) {
      if (field.target === "metadata") {
        const v = (metadataValues[field.key] || "").trim();
        if (v) {
          collectedMetadata.push({ key: field.key, label: field.label, value: v });
        }
      }
    }
    for (const extra of extraFields) {
      const lbl = extra.label.trim();
      const val = extra.value.trim();
      if (lbl && val) {
        const key =
          extra.key.trim() ||
          `custom_${lbl.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 40)}`;
        collectedMetadata.push({ key, label: lbl, value: val });
      }
    }

    const resolvedValidityMode: DocumentValidityMode = expiryDate
      ? "expirable"
      : presetType === "aadhaar" && (nextRenewalDate || issueDate)
      ? "periodic_update"
      : "lifetime";

    const resolvedRenewalDate =
      nextRenewalDate ||
      (presetType === "aadhaar" && issueDate ? addYearsToYmd(issueDate, 10) : "");

    const cleanReminderTime = isUsingDefaultReminderTime
      ? null
      : normalizeReminderTime(reminderTime);

    const hasReminders = reminderDays.length > 0;

    setIsSubmitting(true);
    try {
      if (isEditMode && editId) {
        let latestDoc = await documentService.updateDocument(editId, {
          ownership_type: ownershipType,
          family_id: ownershipType === "family_shared" ? familyId : null,
          holder_name: holderName.trim() || null,
          preset_type: presetType,
          category,
          title: title.trim(),
          issuing_authority: issuingAuthority.trim() || null,
          document_number: documentNumber.trim() || null,
          physical_location: physicalLocation.trim() || null,
          notes: notes.trim() || null,
          metadata: collectedMetadata,
          source_url: sourceUrl,
          validity_mode: resolvedValidityMode,
          issue_date: issueDate || null,
          expiry_date: expiryDate || null,
          next_renewal_date: resolvedRenewalDate || null,
          custom_dates: cleanCustomDates,
          reminder_enabled: hasReminders,
          reminder_days_before: reminderDays,
          reminder_time: cleanReminderTime,
        });

        if (stagedFiles.length > 0) {
          latestDoc = await documentService.uploadAdditionalFiles(editId, {
            files: stagedFiles.map((s) => s.file),
            thumbnails: stagedFiles.map((s) => s.thumbnailFile),
            file_roles: stagedFiles.map((s) => s.role),
          });
        }

        setQuickCache(`doc_detail:${editId}`, latestDoc);

        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("myvello:refresh_documents"));
        }
        setSuccessOverlay({
          title: title.trim() || DOCUMENT_PRESETS[presetType].label,
          masked: documentNumber.trim()
            ? maskDocumentNumber(documentNumber.trim())
            : "",
          isEdit: true,
          redirectTo: `/documents/${editId}`,
        });
      } else {
        await documentService.createDocument({
          ownership_type: ownershipType,
          family_id: ownershipType === "family_shared" ? familyId : null,
          holder_name: holderName.trim() || undefined,
          preset_type: presetType,
          category,
          title: title.trim(),
          issuing_authority: issuingAuthority.trim() || undefined,
          document_number: documentNumber.trim() || undefined,
          physical_location: physicalLocation.trim() || undefined,
          notes: notes.trim() || undefined,
          metadata: collectedMetadata,
          source_url: sourceUrl,
          validity_mode: resolvedValidityMode,
          issue_date: issueDate || undefined,
          expiry_date: expiryDate || undefined,
          next_renewal_date: resolvedRenewalDate || undefined,
          renewal_window_days: DOCUMENT_PRESETS[presetType].renewalWindowDays ?? null,
          custom_dates: cleanCustomDates,
          reminder_enabled: hasReminders,
          reminder_days_before: reminderDays,
          reminder_time: cleanReminderTime,
          ocr_detected_preset: detectionResult?.presetType || null,
          ocr_confidence: detectionResult?.confidence ?? null,
          force_create: allowDuplicateAnyway || undefined,
          files: stagedFiles.map((s) => s.file),
          thumbnails: stagedFiles.map((s) => s.thumbnailFile),
          file_roles: stagedFiles.map((s) => s.role),
        });

        if (ownershipType === "family_shared" && familyId) {
          switchWorkspace(familyId, "document");
        } else {
          switchWorkspace("personal", "document");
        }

        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("myvello:refresh_documents"));
          window.dispatchEvent(new CustomEvent("myvello:live_data_update"));
        }

        setSuccessOverlay({
          title: title.trim() || DOCUMENT_PRESETS[presetType].label,
          masked: documentNumber.trim()
            ? maskDocumentNumber(documentNumber.trim())
            : "",
          isEdit: false,
          redirectTo: "/documents",
        });
      }
    } catch (err: unknown) {
      const eObj = err as { response?: { data?: { message?: string } } };
      setFormError(eObj.response?.data?.message || "Failed to save document. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isColdLoading || isLoadingEdit) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <NewDocumentSkeleton />
      </DashboardLayout>
    );
  }

  if (isEditMode && editLoadError) {
    return (
      <DashboardLayout hideHeader isPopup={true}>
        <div className="relative w-full max-w-2xl mx-auto px-4 sm:px-6 pt-16 pb-16 text-center select-none min-h-dvh flex flex-col justify-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 mx-auto mb-4 shadow-2xs">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#451A03] tracking-tight">
            Unable to Edit Document
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-2 mb-6 leading-relaxed">
            {editLoadError}
          </p>
          <button
            type="button"
            onClick={() => router.push(backHref)}
            className="mx-auto h-10 px-5 rounded-xl border border-amber-200 bg-white hover:bg-amber-50 text-[#451A03] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Document</span>
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const presetMeta = DOCUMENT_PRESETS[presetType];
  const maskedNumber = maskDocumentNumber(documentNumber, presetType);
  const currentStepTitle = WIZARD_STEPS[currentStep - 1]?.title || "Document Upload";
  const primaryStaged = stagedFiles[0] || null;
  const primaryExisting = existingFiles[0] || null;
  const primaryImageStaged = stagedFiles.find((s) => !isPdfDocumentFile(s.file)) || null;
  const primaryImageExisting =
    existingFiles.find(
      (f) => f.mime_type && f.mime_type !== "application/pdf" && f.mime_type.startsWith("image/")
    ) || null;
  const hasAnyPdf =
    stagedFiles.some((s) => isPdfDocumentFile(s.file)) ||
    existingFiles.some((f) => f.mime_type === "application/pdf");
  const canCropPrimary = Boolean(
    primaryImageStaged || (isEditMode && editId && primaryImageExisting)
  );
  const hasAnyAttachment = stagedFiles.length > 0 || existingFiles.length > 0 || Boolean(sourceUrl);

  const activePreviewStaged =
    previewSource === "staged" ? stagedFiles[previewSelectedIdx] || primaryStaged : null;
  const activePreviewExisting =
    previewSource === "existing" ? existingFiles[previewSelectedIdx] || primaryExisting : null;

  const populatedMetadataList = schemaFields
    .map((f) => ({ label: f.label, value: getFieldValue(f).trim() }))
    .filter((item) => item.value !== "");

  const reminderChipsLabel =
    reminderDays.length === 0
      ? "Off"
      : reminderDays
          .slice()
          .sort((a, b) => b - a)
          .map((d) => (d === 0 ? "Due" : d === 180 ? "6m" : `${d}d`))
          .join(", ");

  return (
    <DashboardLayout hideHeader isPopup={true}>
      {/* Desktop Window-Level Top-Right Close Button (matches /emis/new & /subscriptions/new) */}
      <header
        className={cn(
          "hidden lg:flex w-full sticky top-0 z-30 min-h-20 px-8 items-center justify-end pointer-events-none select-none",
          isPopupExiting ? "animate-popup-exit" : "animate-popup-enter"
        )}
      >
        <button
          type="button"
          onClick={handleClosePopup}
          disabled={isPopupExiting}
          aria-label="Close popup and return to Documents"
          title="Close (Esc)"
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-slate-500 hover:text-[#451A03] shadow-[0_4px_16px_-4px_rgba(120,53,15,0.12)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-amber-200"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) {
            processIncomingFiles(e.dataTransfer.files);
          }
        }}
        className={cn(
          "relative w-full min-h-dvh lg:min-h-0 px-4 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),1rem)] lg:pt-0 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] max-w-[1240px] mx-auto select-none",
          isPopupExiting ? "animate-popup-exit pointer-events-none" : "animate-popup-enter"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              processIncomingFiles(e.target.files);
            }
            e.target.value = "";
          }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT / MAIN 3-STEP COLUMN */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {/* Top Bar: Back + Title */}
            <div className="flex items-center justify-between gap-3 pb-0.5 animate-emi-stat-in">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleClosePopup}
                  disabled={isPopupExiting}
                  aria-label="Back to Documents"
                  className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(120,53,15,0.14)] flex items-center justify-center text-[#451A03] transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
                </button>

                <h1 className="text-[17px] sm:text-lg lg:text-[28px] font-black tracking-tight text-[#451A03] truncate">
                  {isEditMode ? "Edit Document" : "Add New Document"}
                </h1>
              </div>

              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF4DB] border border-[#F8DFAC] text-[#9A3412] text-[11px] font-black shadow-2xs shrink-0">
                <Lock className="w-3 h-3" />
                <span>AES-256 Encrypted</span>
              </span>
            </div>

            {/* Persistent Top Document Preview Capsule (Exact 1:1 mirror of Garage & Flutter) */}
            <div
              style={{ animationDelay: "35ms" }}
              className="bg-white rounded-[20px] border border-[#FDE68A] p-3 shadow-[0_4px_18px_-4px_rgba(120,53,15,0.08)] flex items-center justify-between gap-3 animate-emi-stat-in"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative shrink-0">
                  <div className="w-[100px] h-[68px] lg:w-[88px] lg:h-[60px] rounded-[14px] border border-[#FDE68A] bg-gradient-to-b from-white to-[#FFF8EB] overflow-hidden flex items-center justify-center relative">
                    {primaryImageStaged?.previewDataUrl || primaryImageStaged?.objectUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={primaryImageStaged.previewDataUrl || primaryImageStaged.objectUrl}
                        alt={title || "Uploaded document"}
                        className="w-full h-full object-cover"
                      />
                    ) : isEditMode && primaryImageExisting && editId ? (
                      existingThumbOverrides[primaryImageExisting.id] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={existingThumbOverrides[primaryImageExisting.id]}
                          alt={title || "Uploaded document"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <EncryptedThumbnail
                          documentId={editId}
                          file={primaryImageExisting}
                          presetType={presetType}
                          title={title}
                          cacheBust={thumbCacheBust}
                          className="w-full h-full"
                          iconClassName="w-6 h-6"
                          showPdfTag={false}
                        />
                      )
                    ) : hasAnyPdf ? (
                      <div className="w-full h-full flex items-center justify-center relative">
                        <FileText className="w-6.5 h-6.5 text-[#C2410C]" />
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#451A03] text-white text-[8px] font-black leading-none">
                          PDF
                        </span>
                      </div>
                    ) : sourceUrl ? (
                      <Link2 className="w-6 h-6 text-[#C2410C]" />
                    ) : (
                      <ImageIcon className="w-6.5 h-6.5 text-[#C2410C]/85" />
                    )}
                  </div>

                  {/* Floating overhanging top-right Crop circle button (exact mirror of Flutter LucideIcons.crop & Garage Camera button) */}
                  {canCropPrimary && (
                    <button
                      type="button"
                      disabled={isScanning || isPreparingCrop}
                      onClick={handleOpenPrimaryCrop}
                      title="Crop card thumbnail"
                      aria-label="Crop card thumbnail"
                      className="absolute -top-1.5 -right-1.5 w-[26px] h-[26px] rounded-full bg-white hover:bg-[#FFF8EB] border border-[#FDE68A] text-[#C2410C] shadow-[0_3px_10px_-2px_rgba(69,26,3,0.28)] flex items-center justify-center cursor-pointer active:scale-95 transition-transform disabled:opacity-50 touch-manipulation"
                    >
                      {isPreparingCrop ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Crop className="w-[13px] h-[13px]" strokeWidth={2.1} />
                      )}
                    </button>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-[13.5px] sm:text-sm font-black leading-snug line-clamp-2",
                      title.trim() ? "text-[#451A03]" : "text-[#9A6B4C]"
                    )}
                  >
                    {title.trim() || "Document Name"}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span
                      className={cn(
                        "text-[11.5px] font-bold tracking-wider font-mono truncate",
                        maskedNumber ? "text-[#7C2D12]" : "text-[#9A6B4C]/60"
                      )}
                    >
                      {maskedNumber || "xxxxxx"}
                    </span>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#FFF8EB] border border-[#FDE68A] text-[10px] font-bold text-[#C2410C] shrink-0">
                      {hasSelectedPreset ? presetMeta.shortLabel : "Document"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3-Step Continuous Progress Track */}
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#C2410C]">
                  Step {currentStep} of 3: {currentStepTitle}
                </span>
              </div>

              <div className="w-full h-1.5 bg-[#FDE68A]/60 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#EA580C] to-[#9A3412] rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${(currentStep / 3) * 100}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-1 pt-0.5">
                {WIZARD_STEPS.map((step) => {
                  const activeOrDone = step.id <= currentStep;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        if (step.id <= currentStep) {
                          setCurrentStep(step.id);
                          return;
                        }
                        for (let s = 1; s < step.id; s++) {
                          if (!validateStep(s as 1 | 2 | 3)) {
                            setCurrentStep(s as 1 | 2 | 3);
                            return;
                          }
                        }
                        setCurrentStep(step.id);
                      }}
                      className={cn(
                        "text-[11px] truncate transition-colors cursor-pointer py-0.5",
                        step.id === 1
                          ? "text-left"
                          : step.id === 2
                          ? "text-center sm:text-left"
                          : "text-right sm:text-left",
                        activeOrDone
                          ? "font-bold text-[#C2410C]"
                          : "font-medium text-[#9A6B4C]/70 hover:text-[#78350F]"
                      )}
                    >
                      {step.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scanning / Detection Status Banners */}
            {(isScanning || scanStatus) && !scanError && (
              <AiScanProgressBar
                theme="orange"
                label={scanStatus || "Analyzing document with AI Vision..."}
              />
            )}

            {scanError && (
              <div className="rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-xs bg-rose-50 border-rose-200 text-rose-700 font-semibold">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="truncate">{scanError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setScanError(null)}
                  className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {!isScanning && detectionResult && (
              <div className="rounded-2xl border border-[#FDE68A] bg-[#FFF8EB] px-3.5 py-2.5 text-xs font-bold text-[#9A3412] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C2410C] shrink-0" />
                <span className="truncate">
                  {populatedMetadataList.length > 0 || detectionResult.confidence >= 35
                    ? `Auto-detected ${Math.max(populatedMetadataList.length, 1)} ${
                        Math.max(populatedMetadataList.length, 1) === 1 ? "field" : "fields"
                      } with ${
                        detectionResult.engine === "gemini_vision"
                          ? "Gemini Vision AI"
                          : "Smart OCR"
                      }`
                    : "Document scanned — review fields in Step 2"}
                </span>
              </div>
            )}

            {/* Duplicate Document Guard Banner (Creation only) */}
            {duplicateDocumentMatch && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs sm:text-sm font-black text-amber-950">
                        Duplicate Document Already Stored
                      </p>
                      <p className="text-[11px] sm:text-xs text-amber-800 mt-0.5">
                        Matches existing{" "}
                        <strong>{duplicateDocumentMatch.existing_document.title}</strong>
                        {duplicateDocumentMatch.existing_document.holder_name
                          ? ` (${duplicateDocumentMatch.existing_document.holder_name})`
                          : ""}
                        {duplicateDocumentMatch.existing_document.document_number_masked
                          ? ` • ${duplicateDocumentMatch.existing_document.document_number_masked}`
                          : ""}
                        {duplicateDocumentMatch.existing_document.expiry_date
                          ? ` • Exp: ${formatDocumentDate(duplicateDocumentMatch.existing_document.expiry_date)}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/documents/${duplicateDocumentMatch.existing_document.id}`}
                    className="shrink-0 inline-flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    Open Existing &rarr;
                  </Link>
                </div>
                <label className="flex items-center gap-2 text-[11px] font-semibold text-amber-900 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowDuplicateAnyway}
                    onChange={(e) => {
                      setAllowDuplicateAnyway(e.target.checked);
                      if (e.target.checked) setFormError(null);
                    }}
                    className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                  />
                  Save as a separate duplicate document anyway
                </label>
              </div>
            )}

            {formError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* FORM BODY */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (currentStep < 3) handleNext();
                else handleSubmit(e);
              }}
              className="space-y-4"
            >
              {/* ==================== STEP 1: DOCUMENT UPLOAD ==================== */}
              {currentStep === 1 && (
                <div className="space-y-4 animate-emi-loan-in">
                  {/* 3 Action Tiles: Camera | Images/PDF | Add from a link */}
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={() => {
                        setScanError(null);
                        setIsCameraScannerOpen(true);
                      }}
                      className="rounded-2xl border border-[#F8DFAC] bg-gradient-to-b from-[#FFFDF7] via-[#FFF6E2] to-[#FDE8BD] hover:to-[#FCD996] shadow-[0_4px_14px_-4px_rgba(180,83,9,0.14)] py-5 px-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation"
                    >
                      <Camera className="w-6 h-6 text-[#C2410C] stroke-[1.9]" />
                      <span className="text-[12px] sm:text-xs font-black text-[#451A03] text-center leading-tight">
                        Camera
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-2xl border border-[#F8DFAC] bg-gradient-to-b from-[#FFFDF7] via-[#FFF6E2] to-[#FDE8BD] hover:to-[#FCD996] shadow-[0_4px_14px_-4px_rgba(180,83,9,0.14)] py-5 px-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation"
                    >
                      <Upload className="w-6 h-6 text-[#C2410C] stroke-[1.9]" />
                      <span className="text-[12px] sm:text-xs font-black text-[#451A03] text-center leading-tight">
                        Images/PDF
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={() => {
                        setLinkFetchError(null);
                        setIsLinkDrawerOpen((prev) => !prev);
                      }}
                      className={cn(
                        "rounded-2xl border bg-gradient-to-b from-[#FFFDF7] via-[#FFF6E2] to-[#FDE8BD] hover:to-[#FCD996] shadow-[0_4px_14px_-4px_rgba(180,83,9,0.14)] py-5 px-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation",
                        isLinkDrawerOpen
                          ? "border-[#EA580C] ring-2 ring-[#EA580C]/25"
                          : "border-[#F8DFAC]"
                      )}
                    >
                      <Link2 className="w-6 h-6 text-[#C2410C] stroke-[1.9]" />
                      <span className="text-[12px] sm:text-xs font-black text-[#451A03] text-center leading-tight">
                        Add from a link
                      </span>
                    </button>
                  </div>

                  {/* Inline Add from a Link Drawer */}
                  {isLinkDrawerOpen && (
                    <div className="bg-white rounded-[20px] border border-[#FCE8B8] p-4 shadow-[0_4px_20px_-6px_rgba(120,53,15,0.08)] space-y-3 animate-in fade-in duration-150">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200/80 text-[#C2410C] flex items-center justify-center">
                            <Link2 className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-black text-[#451A03]">
                            Import Document from URL
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsLinkDrawerOpen(false)}
                          className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                          aria-label="Close link drawer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="url"
                          value={linkInput}
                          onChange={(e) => {
                            setLinkInput(e.target.value);
                            setLinkFetchError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleImportFromLink();
                            }
                          }}
                          placeholder="https://drive.google.com/... or direct PDF / image URL"
                          className="w-full sm:flex-1 h-10 min-h-[40px] px-3.5 rounded-xl border border-amber-200/90 bg-[#FFFDF8] text-[13px] sm:text-xs font-semibold text-[#451A03] placeholder:text-[#9A6B4C]/60 focus:outline-none focus:bg-white focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/15 transition-all select-text"
                        />
                        <button
                          type="button"
                          disabled={isFetchingLink}
                          onClick={() => handleImportFromLink()}
                          className="h-10 px-4 rounded-xl btn-gradient-amber text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {isFetchingLink ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Fetching...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Fetch &amp; Auto-Fill</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-[11px] text-[#9A6B4C] font-medium leading-snug">
                        Works with direct JPG/PNG/WEBP/PDF links, Google Drive or Dropbox share
                        links, and public document portals.
                      </p>

                      {linkFetchError && (
                        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 space-y-2 text-xs text-rose-700">
                          <div className="flex items-start gap-2 font-semibold">
                            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                            <span>{linkFetchError}</span>
                          </div>
                          {isValidHttpUrl(linkInput) && (
                            <button
                              type="button"
                              onClick={handleAttachReferenceLinkOnly}
                              className="h-8 px-3 rounded-lg bg-white border border-amber-300 text-[#9A3412] text-[11px] font-bold hover:bg-amber-50 cursor-pointer"
                            >
                              Attach as Reference Link Only
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Vault Attachments Grid (Saved existing files in edit mode + newly staged files — Exact Garage & Flutter 1:1) */}
                  {(existingFiles.length > 0 || stagedFiles.length > 0) && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs px-0.5">
                        <span className="font-black text-[#451A03]">
                          Vault Attachments ({existingFiles.length + stagedFiles.length})
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF4DB] border border-[#F8DFAC] text-[10px] font-extrabold text-[#9A3412] shrink-0">
                          <Lock className="w-2.5 h-2.5" />
                          <span>AES-256-GCM</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {existingFiles.map((file, idx) => {
                          const isDeletingThis = deletingExistingFileId === file.id;
                          const isUpdatingRole = updatingRoleFileId === file.id;
                          const currentRole =
                            file.file_role === "archived_version" ? "supporting" : file.file_role;
                          return (
                            <div
                              key={`existing-${file.id}`}
                              className="rounded-[18px] border border-[#FCE8B8] bg-white p-2.5 flex items-center gap-3 shadow-2xs"
                            >
                              <button
                                type="button"
                                onClick={() => openPreviewModal(idx, "existing")}
                                className="shrink-0 cursor-pointer active:scale-95 transition-transform touch-manipulation"
                                title="View full document"
                                aria-label={`Preview ${file.original_filename}`}
                              >
                                <ExistingFullImageThumb
                                  documentId={editId}
                                  file={file}
                                  presetType={presetType}
                                />
                              </button>

                              <div className="flex-1 min-w-0 space-y-1">
                                <button
                                  type="button"
                                  onClick={() => openPreviewModal(idx, "existing")}
                                  className="block w-full text-left cursor-pointer"
                                >
                                  <p className="text-xs font-black text-[#451A03] truncate">
                                    {file.original_filename}
                                  </p>
                                  <p className="text-[10.5px] font-medium text-[#9A6B4C]">
                                    {formatFileSize(file.file_size_bytes)}
                                  </p>
                                </button>
                                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                  <select
                                    value={currentRole}
                                    disabled={isUpdatingRole || !editId}
                                    aria-label="Attachment role"
                                    onChange={async (e) => {
                                      if (!editId) return;
                                      const nextRole = e.target.value as
                                        | "primary"
                                        | "front"
                                        | "back"
                                        | "supporting";
                                      setUpdatingRoleFileId(file.id);
                                      try {
                                        await documentService.updateFileRole(
                                          editId,
                                          file.id,
                                          nextRole
                                        );
                                        setExistingFiles((prev) =>
                                          prev.map((f) =>
                                            f.id === file.id ? { ...f, file_role: nextRole } : f
                                          )
                                        );
                                        showToast("Attachment label updated");
                                      } catch {
                                        showToast("Could not update attachment label");
                                      } finally {
                                        setUpdatingRoleFileId(null);
                                      }
                                    }}
                                    className="text-[10.5px] font-bold bg-[#FFF8EB] border border-[#FDE68A] rounded-lg px-2 py-0.5 text-[#78350F] focus:outline-none focus:border-[#EA580C] cursor-pointer disabled:opacity-50"
                                  >
                                    {DOC_FILE_ROLE_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-50 border border-emerald-200 rounded-lg px-1.5 py-0.5 text-emerald-700">
                                    <CheckCircle2 className="w-2.5 h-2.5" />
                                    Saved
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={isDeletingThis || isScanning || !editId}
                                onClick={() => {
                                  if (!editId) return;
                                  setConfirmDeleteExistingFile(file);
                                }}
                                className="w-8 h-8 rounded-full hover:bg-rose-50 text-[#9A6B4C] hover:text-rose-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors disabled:opacity-40"
                                aria-label="Remove saved attachment"
                                title="Remove attachment"
                              >
                                {isDeletingThis ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <X className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          );
                        })}

                        {stagedFiles.map((item, idx) => {
                          const isPdf = isPdfDocumentFile(item.file);
                          return (
                            <div
                              key={item.id}
                              className="rounded-[18px] border border-[#FCE8B8] bg-white p-2.5 flex items-center gap-3 shadow-2xs"
                            >
                              <button
                                type="button"
                                onClick={() => openPreviewModal(idx, "staged")}
                                className="w-14 h-14 rounded-xl overflow-hidden border border-[#FDE68A] bg-[#FFF8EB] shrink-0 flex items-center justify-center relative cursor-pointer active:scale-95 transition-transform touch-manipulation"
                                title="Click to preview full photo"
                              >
                                {!isPdf && item.objectUrl ? (
                                  // Always show full untouched original in Vault Attachments (never cropped)
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={item.objectUrl}
                                    alt={item.file.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <FileText className="w-6 h-6 text-[#C2410C]" />
                                )}
                                {isPdf && (
                                  <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#451A03]/85 text-white text-[8px] font-black leading-tight">
                                    PDF{item.pageCount > 1 ? ` ${item.pageCount}p` : ""}
                                  </span>
                                )}
                              </button>

                              <div className="flex-1 min-w-0 space-y-1">
                                <button
                                  type="button"
                                  onClick={() => openPreviewModal(idx, "staged")}
                                  className="block w-full text-left cursor-pointer"
                                >
                                  <p className="text-xs font-black text-[#451A03] truncate">
                                    {item.file.name}
                                  </p>
                                  <p className="text-[10.5px] font-medium text-[#9A6B4C]">
                                    {formatFileSize(item.file.size)}
                                  </p>
                                </button>
                                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                  <select
                                    value={item.role}
                                    aria-label="Attachment role"
                                    onChange={(e) => {
                                      const nextRole = e.target.value as StagedFile["role"];
                                      setStagedFiles((prev) =>
                                        prev.map((s) =>
                                          s.id === item.id ? { ...s, role: nextRole } : s
                                        )
                                      );
                                    }}
                                    className="text-[10.5px] font-bold bg-[#FFF8EB] border border-[#FDE68A] rounded-lg px-2 py-0.5 text-[#78350F] focus:outline-none focus:border-[#EA580C] cursor-pointer"
                                  >
                                    {DOC_FILE_ROLE_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemoveStaged(item.id)}
                                className="w-8 h-8 rounded-full hover:bg-rose-50 text-[#9A6B4C] hover:text-rose-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                                aria-label="Remove file"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Mixed-Document Conflict Guard Card */}
                      {mixedConflict && stagedFiles.length > 1 && (
                        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 space-y-2.5 shadow-2xs">
                          <div className="flex items-start gap-2.5">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="text-xs font-black text-amber-950">
                                Different Document Detected in Same Upload
                              </p>
                              <p className="text-[11px] font-medium text-amber-800 mt-0.5 leading-snug">
                                {mixedConflict.reason} To keep expiry tracking and search accurate,
                                store each document separately.
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={handleKeepFirstDocument}
                              className="h-7 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer active:scale-95"
                            >
                              Keep First Document
                            </button>
                            <button
                              type="button"
                              onClick={handleReplaceWithNewDocument}
                              className="h-7 px-3 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold cursor-pointer active:scale-95"
                            >
                              Replace with New
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Linked URL Reference Card */}
                  {sourceUrl && (
                    <div className="rounded-[18px] border border-[#FCE8B8] bg-white p-3 flex items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-[#C2410C] flex items-center justify-center shrink-0">
                          <Link2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-black text-[#451A03] block truncate">
                            {linkWebMeta?.title || "Imported from Link"}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 block truncate">
                            {sourceUrl}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 rounded-lg hover:bg-amber-50 text-[#C2410C] flex items-center justify-center"
                          title="Open link"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setSourceUrl(null);
                            setLinkWebMeta(null);
                            if (stagedFiles.length === 0 && !isEditMode) {
                              resetScannedFormState();
                            }
                          }}
                          className="w-8 h-8 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                          aria-label="Remove link"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {errors.upload && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-700">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>{errors.upload}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          clearError("upload");
                          setCurrentStep(2);
                        }}
                        className="text-[11px] font-black text-[#C2410C] hover:underline cursor-pointer"
                      >
                        Enter manually instead &rarr;
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ==================== STEP 2: AUTO UPDATE DATA ==================== */}
              {currentStep === 2 && (
                <div className="space-y-3 animate-emi-loan-in">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-black text-[#451A03]">Auto Updated Data</h2>
                    {stagedFiles.length > 0 && (
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={handleRescanAttachments}
                        className="h-7 px-2.5 rounded-full bg-[#FFF4DB] hover:bg-[#FDEAC4] border border-[#F6D794] text-[#9A3412] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={cn("w-3 h-3", isScanning && "animate-spin")} />
                        <span>Re-scan</span>
                      </button>
                    )}
                  </div>

                  {/* Single Clean Grouped Card with Dynamic Preset-Specific Rows (Warm Amber Theme matching Garage 1:1) */}
                  <div className="bg-white rounded-[20px] border border-[#FDE68A] shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)] divide-y divide-[#FEF3C7]">
                    {/* Row 1: Document Type Selector * */}
                    <div ref={documentTypeMenuRef}>
                      <button
                        type="button"
                        onClick={() => setIsDocumentTypeOpen((prev) => !prev)}
                        className={cn(
                          "w-full min-h-[54px] px-4 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#FFFBF2] transition-colors",
                          isDocumentTypeOpen ? "rounded-t-[20px] bg-[#FFF8EB]/70" : "rounded-t-[20px]"
                        )}
                      >
                        <div className="min-w-0">
                          <span className="text-[10.5px] font-bold text-[#9A6B4C] block leading-none mb-1">
                            Document <span className="text-rose-500">*</span>
                          </span>
                          <div className="flex items-center gap-2 min-w-0">
                            <PresetGlyph
                              presetType={presetType}
                              className="w-4 h-4 text-[#EA580C] shrink-0"
                            />
                            <span className="text-[14px] sm:text-sm font-black text-[#451A03] truncate">
                              {presetMeta.label}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <ChevronDown
                            className={cn(
                              "w-4 h-4 text-[#9A6B4C] transition-transform",
                              isDocumentTypeOpen && "rotate-180 text-[#EA580C]"
                            )}
                          />
                        </div>
                      </button>

                      {isDocumentTypeOpen && (
                        <div className="p-2.5 border-t border-[#FEF3C7] bg-[#FFFBF2] flex flex-wrap gap-1.5 animate-in fade-in duration-150">
                          {DOCUMENT_PRESET_LIST.map((p) => {
                            const selected = presetType === p.key;
                            return (
                              <button
                                key={p.key}
                                type="button"
                                onClick={() => {
                                  applyPresetDefaults(p.key, false);
                                  setIsDocumentTypeOpen(false);
                                }}
                                className={cn(
                                  "shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs border inline-flex items-center gap-1.5 transition-colors cursor-pointer active:scale-95 touch-manipulation",
                                  selected
                                    ? "bg-[#EA580C] text-white border-[#EA580C] font-bold shadow-2xs"
                                    : "bg-white border-[#FDE68A] text-[#78350F] font-semibold hover:border-orange-300 hover:bg-[#FFF8EB]"
                                )}
                              >
                                <PresetGlyph presetType={p.key} className="w-3.5 h-3.5" />
                                <span>{p.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Row 2: Document Title * */}
                    <div>
                      <div className="relative px-4 py-2 min-h-[54px] flex items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <label
                            htmlFor="doc-title-input"
                            className="text-[10.5px] font-bold text-[#9A6B4C] block leading-none mb-1"
                          >
                            Document Title <span className="text-rose-500">*</span>
                          </label>
                          <input
                            id="doc-title-input"
                            type="text"
                            required
                            value={title}
                            onChange={(e) => {
                              setTitle(e.target.value);
                              clearError("title");
                            }}
                            placeholder={`e.g. ${presetMeta.label}`}
                            className={cn(
                              "w-full bg-transparent border-0 p-0 text-[14px] sm:text-sm font-bold placeholder:font-medium placeholder:text-[#9A6B4C]/55 focus:outline-none select-text",
                              errors.title ? "text-rose-900" : "text-[#451A03]"
                            )}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const nextTitle =
                              detectionResult?.presetType === presetType &&
                              detectionResult.suggestedTitle
                                ? detectionResult.suggestedTitle
                                : holderName.trim() && presetType === "voter_id"
                                ? `Voter ID of ${holderName.trim()}`
                                : holderName.trim() && presetType !== "custom"
                                ? `${presetMeta.shortLabel} of ${holderName.trim()}`
                                : presetMeta.label;
                            setTitle(nextTitle);
                            clearError("title");
                          }}
                          title="Auto-fill title"
                          aria-label="Auto-fill document title"
                          className="w-8 h-8 rounded-full hover:bg-[#FFF8EB] text-[#9A6B4C]/70 hover:text-[#EA580C] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </div>

                      {errors.title && (
                        <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.title}</span>
                        </p>
                      )}
                    </div>

                    {/* Rows 3+: Dynamic Document-Type-Specific Fields (hide empty optional fields after scan) */}
                    {(() => {
                      const shouldFilterEmpty =
                        Boolean(detectionResult) && !isEditMode && !showAllSchemaFields;
                      const visibleSchemaFields = shouldFilterEmpty
                        ? schemaFields.filter((field) => {
                            const val = getFieldValue(field);
                            const autoVal = getAutoDetectedFieldValue(field);
                            return (
                              Boolean(field.required) ||
                              Boolean(val.trim()) ||
                              Boolean(autoVal.trim())
                            );
                          })
                        : schemaFields;

                      return visibleSchemaFields.map((field) => {
                      const val = getFieldValue(field);
                      const autoVal = getAutoDetectedFieldValue(field);
                      const hasError = field.key === "holder_name" && Boolean(errors.holder_name);

                      return (
                        <div key={`${presetType}-${field.key}`}>
                          {field.inputType === "date" ? (
                            <CustomDatePicker
                              variant="grouped"
                              layout="stacked"
                              theme="amber"
                              alignIconToAction
                              label={field.label}
                              value={val}
                              onChange={(next) => setFieldValue(field, next)}
                              placeholder={field.placeholder || "Select date"}
                              required={field.required}
                              hasError={hasError}
                            />
                          ) : (
                          <div className="relative px-4 py-2 min-h-[54px] flex items-center justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <label
                                htmlFor={`doc-field-${field.key}`}
                                className="text-[10.5px] font-bold text-[#9A6B4C] flex items-center gap-1.5 leading-none mb-1"
                              >
                                <span>
                                  {field.label}
                                  {field.required && <span className="text-rose-500 ml-0.5">*</span>}
                                </span>
                              </label>
                              <input
                                id={`doc-field-${field.key}`}
                                type="text"
                                value={val}
                                onChange={(e) => setFieldValue(field, e.target.value)}
                                placeholder={field.placeholder}
                                className={cn(
                                  "w-full bg-transparent border-0 py-0.5 px-0 text-[14px] sm:text-sm font-bold leading-snug placeholder:font-medium placeholder:text-[#9A6B4C]/55 focus:outline-none select-text",
                                  field.target === "document_number" && "font-mono",
                                  hasError ? "text-rose-900" : "text-[#451A03]"
                                )}
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                if (autoVal) {
                                  setFieldValue(field, autoVal);
                                  showToast(`Restored auto-detected ${field.label}`);
                                } else if (field.key === "holder_name" && user?.name) {
                                  setFieldValue(field, user.name);
                                }
                              }}
                              title={
                                autoVal
                                  ? `Auto-detected: ${autoVal}`
                                  : "Editable field (auto-fills when detected)"
                              }
                              aria-label={`Auto-sync ${field.label}`}
                              className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0",
                                autoVal
                                  ? "text-[#EA580C] hover:bg-[#FFF8EB]"
                                  : "text-[#9A6B4C]/55 hover:bg-[#FFF8EB] hover:text-[#C2410C]"
                              )}
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          </div>
                          )}

                          {hasError && (
                            <p className="text-[11px] font-semibold text-rose-500 px-4 pb-2.5 flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{errors.holder_name}</span>
                            </p>
                          )}
                        </div>
                      );
                    });
                    })()}

                    {/* Extra / Detected Certificate Key-Value Fields (2-row borderless sub-card matching Step 3 & Flutter 1:1) */}
                    {extraFields.length > 0 && (
                      <div className="px-4 py-3 space-y-2.5 bg-[#FFFBF2]/55">
                        {extraFields.map((extra, idx) => (
                          <div
                            key={extra.key || idx}
                            className="rounded-2xl border border-[#FDE68A] bg-white divide-y divide-[#FEF3C7] transition-colors focus-within:border-[#EA580C]/50"
                          >
                            {/* Row 1: Field Name + Trash Action */}
                            <div className="px-3.5 py-2 flex items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <span className="text-[10px] font-bold text-[#9A6B4C] block leading-none mb-1">
                                  Field Name
                                </span>
                                <input
                                  type="text"
                                  value={extra.label}
                                  onChange={(e) => {
                                    const nextLabel = e.target.value;
                                    setExtraFields((prev) =>
                                      prev.map((f, i) =>
                                        i === idx ? { ...f, label: nextLabel } : f
                                      )
                                    );
                                  }}
                                  placeholder="e.g. Ward / Zone"
                                  className="w-full bg-transparent border-0 p-0 text-[13px] font-bold text-[#451A03] placeholder:font-medium placeholder:text-[#9A6B4C]/55 focus:outline-none select-text"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setExtraFields((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="h-8 w-8 rounded-xl bg-[#FFFDF8] hover:bg-rose-50 border border-[#FDE68A] hover:border-rose-200 text-[#9A6B4C] hover:text-rose-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                                aria-label="Remove custom field"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Row 2: Field Value */}
                            <div className="px-3.5 py-2">
                              <span className="text-[10px] font-bold text-[#9A6B4C] block leading-none mb-1">
                                Field Value
                              </span>
                              <input
                                type="text"
                                value={extra.value}
                                onChange={(e) => {
                                  const nextVal = e.target.value;
                                  setExtraFields((prev) =>
                                    prev.map((f, i) => (i === idx ? { ...f, value: nextVal } : f))
                                  );
                                }}
                                placeholder="Enter value"
                                className="w-full bg-transparent border-0 p-0 text-[13px] font-bold text-[#451A03] placeholder:font-medium placeholder:text-[#9A6B4C]/55 focus:outline-none select-text"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Footer: Toggle Empty Schema Fields & Add Custom Field (Exact Garage 1:1 in Warm Amber) */}
                    {(() => {
                      const emptyCount =
                        detectionResult && !isEditMode
                          ? schemaFields.filter(
                              (f) =>
                                !f.required &&
                                !getFieldValue(f).trim() &&
                                !getAutoDetectedFieldValue(f).trim()
                            ).length
                          : 0;
                      return (
                        <div className="px-4 py-3 bg-[#FFF8EB]/55 rounded-b-[20px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                          <span className="text-[11px] font-semibold text-[#9A6B4C]">
                            {emptyCount > 0 && !showAllSchemaFields
                              ? `${emptyCount} empty optional ${emptyCount === 1 ? "field" : "fields"} hidden`
                              : "Need another detail from this certificate?"}
                          </span>
                          <div className="flex items-center gap-2">
                            {emptyCount > 0 && (
                              <button
                                type="button"
                                onClick={() => setShowAllSchemaFields((prev) => !prev)}
                                className="h-8 px-3 rounded-xl bg-white hover:bg-[#FFF4DB]/70 border border-[#FDE68A] text-[#78350F] text-xs font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-colors"
                              >
                                <span>
                                  {showAllSchemaFields ? "Hide empty" : `Show ${emptyCount} more`}
                                </span>
                                <ChevronDown
                                  className={cn(
                                    "w-3 h-3 transition-transform",
                                    showAllSchemaFields && "rotate-180"
                                  )}
                                />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleAddExtraField}
                              className="h-8 px-3 rounded-xl bg-[#FFF4DB] hover:bg-[#FDEAC4] border border-[#F6D794] text-[#9A3412] text-xs font-black inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Add Field</span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* ==================== STEP 3: SCHEDULE & ALERTS ==================== */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  {/* Section 1: Date & Progress */}
                  <div className="space-y-2 animate-emi-loan-in">
                    <h2 className="text-[15px] font-black text-[#451A03]">Date &amp; Progress</h2>

                    <div className="bg-white rounded-[20px] border border-[#FDE68A] shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)] divide-y divide-[#FEF3C7]">
                      {/* Row 1: Expiry Date */}
                      <div>
                        <CustomDatePicker
                          variant="grouped"
                          theme="amber"
                          label="Expiry Date"
                          value={expiryDate}
                          onChange={setExpiryDate}
                          placeholder={
                            presetMeta.defaultValidityMode === "lifetime"
                              ? "Optional (Lifetime)"
                              : "Select date"
                          }
                        />
                        {detectionResult?.extractedExpiryDate &&
                          expiryDate !== detectionResult.extractedExpiryDate && (
                            <div className="px-4 pb-2.5 flex items-center justify-between text-[11px]">
                              <span className="text-[#9A6B4C] font-medium">
                                Detected from document:{" "}
                                <strong className="text-[#9A3412]">
                                  {formatDocumentDate(detectionResult.extractedExpiryDate)}
                                </strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => setExpiryDate(detectionResult.extractedExpiryDate)}
                                className="font-bold text-[#EA580C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Use Detected</span>
                              </button>
                            </div>
                          )}
                      </div>

                      {/* Row 2: Extra Milestone Dates (Optional) */}
                      <div className="px-4 py-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] sm:text-sm font-semibold text-[#7C2D12]">
                            Extra Milestone Dates (Optional)
                          </span>
                          <button
                            type="button"
                            onClick={handleAddCustomDate}
                            className="h-8 px-3 rounded-xl bg-[#FFF4DB] hover:bg-[#FDEAC4] border border-[#F6D794] text-[#9A3412] text-xs font-black inline-flex items-center gap-1 cursor-pointer active:scale-95 shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Add Date</span>
                          </button>
                        </div>

                        {customDates.map((cd, idx) => (
                          <div
                            key={cd.id}
                            className="rounded-2xl border border-[#FDE68A] bg-[#FFFBF2]/70 divide-y divide-[#FEF3C7] transition-colors focus-within:border-[#EA580C]/50"
                          >
                            {/* Row 1: Borderless Milestone Label + Trash Action */}
                            <div className="px-3.5 py-2 flex items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <span className="text-[10px] font-bold text-[#9A6B4C] block leading-none mb-1">
                                  Milestone Name
                                </span>
                                <input
                                  type="text"
                                  value={cd.label}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setCustomDates((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, label: val } : item
                                      )
                                    );
                                  }}
                                  placeholder="e.g. Biometric Update, Renewal Check"
                                  className="w-full bg-transparent border-0 p-0 text-[13px] font-bold text-[#451A03] placeholder:font-medium placeholder:text-[#9A6B4C]/55 focus:outline-none select-text"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomDates((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="h-8 w-8 rounded-xl bg-white/90 hover:bg-rose-50 border border-[#FDE68A] hover:border-rose-200 text-[#9A6B4C] hover:text-rose-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                                aria-label="Remove milestone date"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Row 2: Seamless Grouped Date Picker */}
                            <CustomDatePicker
                              variant="grouped"
                              theme="amber"
                              label="Target Date"
                              value={cd.date}
                              onChange={(val) => {
                                setCustomDates((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, date: val } : item
                                  )
                                );
                              }}
                              placeholder="Select date"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Document Share With (Exact mirror of EMI & Subscription wizards) */}
                  <div
                    className="space-y-2 animate-emi-loan-in"
                    style={{ animationDelay: "45ms" }}
                    ref={shareMenuRef}
                  >
                    <h2 className="text-[15px] font-black text-[#451A03]">Document Share With</h2>

                    <div
                      className={cn(
                        "bg-white rounded-[20px] border shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)] divide-y divide-[#FEF3C7]",
                        errors.vault ? "border-rose-300" : "border-[#FDE68A]"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setIsShareMenuOpen((prev) => {
                            if (prev) setShowOtherGroups(false);
                            return !prev;
                          })
                        }
                        className={cn(
                          "w-full min-h-[52px] px-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FFFBF2] transition-colors",
                          isShareMenuOpen ? "rounded-t-[20px]" : "rounded-[20px]"
                        )}
                      >
                        {!hasSelectedVault ? (
                          <>
                            <span className="text-[13.5px] sm:text-sm font-semibold text-[#7C2D12]">
                              Select Private or groups
                              <span className="text-rose-500 font-bold ml-1">*</span>
                            </span>
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 text-[#9A6B4C] transition-transform shrink-0",
                                isShareMenuOpen && "rotate-180 text-[#EA580C]"
                              )}
                            />
                          </>
                        ) : ownershipType === "personal" ? (
                          <>
                            <div className="min-w-0">
                              <span className="text-[13.5px] sm:text-sm font-bold text-[#451A03] block truncate">
                                Personal Vault
                              </span>
                              <span className="text-[10.5px] font-medium text-[#9A6B4C] block">
                                Private &bull; Only you
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <MemberAvatarStack type="personal" size="sm" theme="amber" />
                              <ChevronDown
                                className={cn(
                                  "w-4 h-4 text-[#9A6B4C] transition-transform",
                                  isShareMenuOpen && "rotate-180 text-[#EA580C]"
                                )}
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="min-w-0">
                              <span className="text-[13.5px] sm:text-sm font-bold text-[#451A03] block truncate">
                                {selectedFamily?.name || "Group Vault"}
                              </span>
                              <span className="text-[10.5px] font-medium text-[#9A6B4C] block">
                                Group Vault &bull; {selectedFamily?.members_count || 1}{" "}
                                {(selectedFamily?.members_count || 1) === 1 ? "Member" : "Members"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <MemberAvatarStack
                                members={selectedFamily?.members_preview}
                                count={selectedFamily?.members_count}
                                type="family"
                                size="sm"
                                theme="amber"
                              />
                              <ChevronDown
                                className={cn(
                                  "w-4 h-4 text-[#9A6B4C] transition-transform",
                                  isShareMenuOpen && "rotate-180 text-[#EA580C]"
                                )}
                              />
                            </div>
                          </>
                        )}
                      </button>

                      {isShareMenuOpen && (
                        <div className="p-2 space-y-1 bg-[#FFFBF2] rounded-b-[20px] animate-in fade-in duration-150">
                          {(() => {
                            const isPersonalSelected =
                              hasSelectedVault && ownershipType === "personal";
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  setHasSelectedVault(true);
                                  setOwnershipType("personal");
                                  setFamilyId(null);
                                  clearError("vault");
                                  setIsShareMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer touch-manipulation border",
                                  isPersonalSelected
                                    ? "bg-[#FFF4DB]/85 text-[#451A03] font-bold border-[#FDE68A]"
                                    : "border-transparent hover:bg-white text-[#7C2D12]"
                                )}
                              >
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-[#451A03] block truncate">
                                    Personal Vault
                                  </span>
                                  <span className="text-[10.5px] font-medium text-[#9A6B4C] block">
                                    Private &bull; Only you
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <MemberAvatarStack type="personal" size="sm" theme="amber" />
                                  {isPersonalSelected && (
                                    <Check className="w-4 h-4 text-[#EA580C] shrink-0 stroke-[2.5]" />
                                  )}
                                </div>
                              </button>
                            );
                          })()}

                          {docFamilies.map((fam) => {
                            const isSelected =
                              hasSelectedVault &&
                              ownershipType === "family_shared" &&
                              familyId === fam.id;
                            return (
                              <button
                                key={fam.id}
                                type="button"
                                onClick={() => {
                                  setHasSelectedVault(true);
                                  setOwnershipType("family_shared");
                                  setFamilyId(fam.id);
                                  clearError("vault");
                                  setIsShareMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer touch-manipulation border",
                                  isSelected
                                    ? "bg-[#FFF4DB]/85 text-[#451A03] font-bold border-[#FDE68A]"
                                    : "border-transparent hover:bg-white text-[#7C2D12]"
                                )}
                              >
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-[#451A03] block truncate">
                                    {fam.name}
                                  </span>
                                  <span className="text-[10.5px] font-medium text-[#9A6B4C] block">
                                    Group Vault &bull; {fam.members_count || 1}{" "}
                                    {(fam.members_count || 1) === 1 ? "Member" : "Members"}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <MemberAvatarStack
                                    members={fam.members_preview}
                                    count={fam.members_count}
                                    type="family"
                                    size="sm"
                                    theme="amber"
                                  />
                                  {isSelected && (
                                    <Check className="w-4 h-4 text-[#EA580C] shrink-0 stroke-[2.5]" />
                                  )}
                                </div>
                              </button>
                            );
                          })}

                          {otherOwnedFamilies.length > 0 && (
                            <div className="pt-1 mt-1 border-t border-[#FEF3C7]">
                              <button
                                type="button"
                                onClick={() => setShowOtherGroups((prev) => !prev)}
                                aria-expanded={showOtherGroups}
                                className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left hover:bg-white transition-colors cursor-pointer touch-manipulation"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[11px] font-bold text-[#7C2D12] truncate">
                                    Existing EMI / Sub / Garage Groups
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded-full bg-[#FFF4DB] border border-[#FDE68A] text-[#C2410C] text-[10px] font-extrabold leading-none shrink-0">
                                    {otherOwnedFamilies.length}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0 text-[10.5px] font-bold text-[#C2410C]">
                                  <span>{showOtherGroups ? "Hide" : "Show"}</span>
                                  <ChevronDown
                                    className={cn(
                                      "w-3.5 h-3.5 transition-transform duration-150",
                                      showOtherGroups && "rotate-180"
                                    )}
                                  />
                                </div>
                              </button>

                              {showOtherGroups && (
                                <div className="mt-1 space-y-1 max-h-44 overflow-y-auto pr-0.5 animate-in fade-in duration-150">
                                  {otherOwnedFamilies.map((fam) => {
                                    const isBusy = enablingFamilyId === fam.id;
                                    const existingScopeLabels = normalizeGroupFeatures(fam.features)
                                      .map((f) => GROUP_FEATURE_CONFIG[f].rowBadgeLabel)
                                      .join(", ");
                                    return (
                                      <button
                                        key={fam.id}
                                        type="button"
                                        disabled={enablingFamilyId !== null}
                                        onClick={async () => {
                                          if (enablingFamilyId !== null) return;
                                          setEnablingFamilyId(fam.id);
                                          setGroupActionError(null);
                                          try {
                                            const nextFeatures = mergeGroupFeature(
                                              fam.features,
                                              "document"
                                            );
                                            await familyService.updateFamily(fam.id, {
                                              features: nextFeatures,
                                            });
                                            await refreshWorkspaces(true);
                                            setHasSelectedVault(true);
                                            setOwnershipType("family_shared");
                                            setFamilyId(fam.id);
                                            clearError("vault");
                                            setShowOtherGroups(false);
                                            setIsShareMenuOpen(false);
                                          } catch (err: unknown) {
                                            const errObj = err as {
                                              response?: { data?: { message?: string } };
                                            };
                                            setGroupActionError(
                                              errObj.response?.data?.message ||
                                                "Could not enable Documents for this group."
                                            );
                                          } finally {
                                            setEnablingFamilyId(null);
                                          }
                                        }}
                                        className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left bg-white/85 hover:bg-white border border-[#FDE68A]/80 hover:border-[#F6D794] text-[#451A03] transition-colors cursor-pointer touch-manipulation disabled:opacity-60"
                                      >
                                        <div className="min-w-0">
                                          <span className="text-xs font-bold text-[#451A03] block truncate">
                                            {fam.name}
                                          </span>
                                          <span className="text-[10px] font-medium text-[#9A6B4C] block truncate">
                                            {existingScopeLabels} &bull; {fam.members_count || 1}{" "}
                                            {(fam.members_count || 1) === 1
                                              ? "Member"
                                              : "Members"}
                                          </span>
                                        </div>
                                        <span className="px-2 py-1 rounded-lg bg-[#FFF4DB] border border-[#FDE68A] text-[#9A3412] text-[10.5px] font-bold shrink-0">
                                          {isBusy ? "Adding..." : "+ Use for Doc"}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="px-2 pt-2 mt-1 border-t border-[#FEF3C7] flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#9A6B4C] text-[11px] font-medium">
                              {docFamilies.length === 0
                                ? "Need a shared Doc group?"
                                : "Share with a new group?"}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setGroupActionError(null);
                                setShowOtherGroups(false);
                                setIsShareMenuOpen(false);
                                setIsCreateGroupOpen(true);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-[#FFF4DB] hover:bg-[#FDEAC4] border border-[#F6D794] font-bold text-[#9A3412] inline-flex items-center gap-1 transition-colors cursor-pointer active:scale-95 touch-manipulation"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Create Doc Group</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {errors.vault && (
                      <p className="text-[11px] font-semibold text-rose-500 px-1 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.vault}</span>
                      </p>
                    )}

                    {groupActionError && (
                      <p className="text-[11px] font-semibold text-rose-500 px-1 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{groupActionError}</span>
                      </p>
                    )}
                  </div>

                  {/* Section 3: Automated Reminder Alerts */}
                  <div
                    className="space-y-2 animate-emi-loan-in"
                    style={{ animationDelay: "90ms" }}
                    ref={reminderTimeRef}
                  >
                    <h2 className="text-[15px] font-black text-[#451A03]">
                      Automated Reminder Alerts
                    </h2>

                    <div className="bg-white rounded-[20px] border border-[#FDE68A] shadow-[0_4px_20px_-6px_rgba(120,53,15,0.06)] divide-y divide-[#FEF3C7]">
                      {/* Row 1: 8 Compact Cadence Checkboxes (2x4 grid matching Image 3) */}
                      <div className="px-3.5 py-3.5 grid grid-cols-4 gap-x-1.5 gap-y-2.5">
                        {REMINDER_DAY_OPTIONS.map((opt) => {
                          const checked = reminderDays.includes(opt.days);
                          return (
                            <label
                              key={opt.days}
                              className="flex items-center justify-start gap-1.5 py-0.5 rounded-xl cursor-pointer select-none touch-manipulation"
                            >
                              <span
                                className={cn(
                                  "w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                                  checked
                                    ? "bg-[#EA580C] border-[#EA580C] text-white"
                                    : "bg-amber-50/70 border-amber-200 text-transparent"
                                )}
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={checked}
                                onChange={() => toggleReminderDay(opt.days)}
                              />
                              <span className="text-[11px] sm:text-xs font-semibold text-[#7C2D12] truncate">
                                {opt.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      {/* Row 2: Reminder Time (Exact mirror of Garage in Warm Amber) */}
                      {(() => {
                        const hasActiveReminderDays = reminderDays.length > 0;
                        const displayTime = isUsingDefaultReminderTime
                          ? userDefaultReminderTime
                          : reminderTime;

                        return (
                          <div>
                            <div className="px-4 min-h-[52px] flex items-center justify-between gap-2">
                              <button
                                type="button"
                                disabled={!hasActiveReminderDays}
                                onClick={() => {
                                  if (!hasActiveReminderDays) return;
                                  setIsReminderTimeOpen((prev) => !prev);
                                }}
                                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer py-2 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <Clock className="w-4 h-4 text-[#C2410C] shrink-0" />
                                <span className="text-[13.5px] sm:text-sm font-semibold text-[#7C2D12] truncate">
                                  Reminder Time
                                </span>
                              </button>

                              {hasActiveReminderDays ? (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setIsReminderTimeOpen((prev) => !prev)}
                                    className="px-2 py-1 rounded-lg hover:bg-[#FFF8EB] inline-flex items-center gap-1.5 text-sm font-black text-[#451A03] cursor-pointer transition-colors"
                                  >
                                    <span>{formatReminderTimeDisplay(displayTime)}</span>
                                    <span
                                      className={cn(
                                        "px-1.5 py-0.5 rounded-full text-[10px] font-bold border",
                                        isUsingDefaultReminderTime
                                          ? "bg-[#FFFBF2] text-[#9A6B4C] border-[#FDE68A]"
                                          : "bg-[#FFF4DB] text-[#C2410C] border-[#F6D794]"
                                      )}
                                    >
                                      {isUsingDefaultReminderTime ? "Default" : "Custom"}
                                    </span>
                                  </button>

                                  {!isUsingDefaultReminderTime && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsUsingDefaultReminderTime(true);
                                        setReminderTime(userDefaultReminderTime);
                                      }}
                                      title={`Reset to Reminder Settings default (${formatReminderTimeDisplay(
                                        userDefaultReminderTime
                                      )})`}
                                      aria-label="Reset to default reminder time"
                                      className="p-1 rounded-md hover:bg-[#FFF4DB] text-[#9A6B4C] hover:text-[#451A03] cursor-pointer transition-colors"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs font-semibold text-[#9A6B4C]">
                                  Alerts Off
                                </span>
                              )}
                            </div>

                            {isReminderTimeOpen && hasActiveReminderDays && (
                              <div className="px-4 pb-3.5 pt-2.5 border-t border-[#FEF3C7] bg-[#FFFBF2] rounded-b-[20px] animate-in fade-in duration-150">
                                <ReminderTimePickerPanel
                                  theme="amber"
                                  value={
                                    isUsingDefaultReminderTime
                                      ? null
                                      : normalizeReminderTime(reminderTime)
                                  }
                                  defaultTime={userDefaultReminderTime}
                                  allowUseDefault
                                  onSelect={(nextTime) => {
                                    if (!nextTime) {
                                      setIsUsingDefaultReminderTime(true);
                                      setReminderTime(userDefaultReminderTime);
                                    } else {
                                      setIsUsingDefaultReminderTime(false);
                                      setReminderTime(nextTime);
                                    }
                                    setIsReminderTimeOpen(false);
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Navigation Buttons */}
              {(currentStep > 1 || hasAnyAttachment || isEditMode) && (
                <div className="pt-2 flex items-center gap-3">
                  {currentStep > 1 && (
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous Step"
                      className="w-12 h-12 min-h-[48px] rounded-2xl bg-white hover:bg-amber-50/70 border border-[#FCE8B8] shadow-xs flex items-center justify-center text-[#451A03] transition-all cursor-pointer active:scale-95 shrink-0 touch-manipulation"
                    >
                      <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
                    </button>
                  )}

                  {currentStep < 3 ? (
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={handleNext}
                      className="flex-1 h-12 min-h-[48px] rounded-2xl btn-gradient-amber text-white text-sm font-extrabold shadow-md shadow-orange-600/25 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-50 touch-manipulation"
                    >
                      <span>Next Step</span>
                      <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleSubmit()}
                      className="flex-1 h-12 min-h-[48px] rounded-2xl btn-gradient-amber text-white text-sm font-extrabold shadow-md shadow-orange-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 touch-manipulation"
                    >
                      {isSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : null}
                      <span>
                        {isEditMode
                          ? isSubmitting
                            ? "Saving Changes..."
                            : "Save Document Changes"
                          : isSubmitting
                          ? "Encrypting & Saving..."
                          : "Encrypt & Save to Vault"}
                      </span>
                      {!isSubmitting && <Check className="w-4 h-4 stroke-[2.8]" />}
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>

          {/* RIGHT COLUMN (DESKTOP lg+): Live Document Vault Preview Card */}
          <div
            style={{ animationDelay: "80ms" }}
            className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-24 space-y-4 animate-emi-calendar-in"
          >
            <div className="bg-white rounded-[22px] border border-[#FCE8B8] p-5 shadow-[0_4px_24px_-4px_rgba(120,53,15,0.08)] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF6E2] border border-[#F8DFAC] flex items-center justify-center text-[#EA580C] shrink-0">
                    <PresetGlyph presetType={presetType} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-[#9A6B4C] uppercase tracking-wider block truncate">
                      {presetMeta.label}
                    </span>
                    <h4 className="text-xs font-black text-[#451A03] truncate">
                      {title.trim() || (isEditMode ? "Edit Document" : "New Vault Document")}
                    </h4>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-[#9A3412] border border-amber-200/80 shrink-0">
                  <Lock className="w-2.5 h-2.5" />
                  <span>Vault</span>
                </span>
              </div>

              {/* Large Visual Preview Thumbnail + Corner Crop Button (Matches Garage Desktop Stage) */}
              <div className="rounded-2xl border border-[#FDE68A] bg-gradient-to-b from-white to-[#FFF8EB] h-44 overflow-hidden flex items-center justify-center relative">
                {primaryImageStaged?.previewDataUrl || primaryImageStaged?.objectUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={primaryImageStaged.previewDataUrl || primaryImageStaged.objectUrl}
                    alt={title || "Document preview"}
                    className="w-full h-full object-cover"
                  />
                ) : isEditMode && primaryImageExisting && editId ? (
                  existingThumbOverrides[primaryImageExisting.id] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={existingThumbOverrides[primaryImageExisting.id]}
                      alt={title || "Document preview"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <EncryptedThumbnail
                      documentId={editId}
                      file={primaryImageExisting}
                      presetType={presetType}
                      title={title}
                      cacheBust={thumbCacheBust}
                      className="w-full h-full"
                    />
                  )
                ) : hasAnyPdf ? (
                  <div className="text-center p-4 space-y-1.5">
                    <div className="w-11 h-11 rounded-2xl bg-amber-100/70 text-[#C2410C] flex items-center justify-center mx-auto">
                      <FileText className="w-5 h-5" />
                    </div>
                    <p className="text-[11px] font-bold text-[#78350F]">PDF Document Attached</p>
                  </div>
                ) : (
                  <div className="text-center p-4 space-y-1.5">
                    <div className="w-11 h-11 rounded-2xl bg-[#FFF4DB] border border-[#FDE68A] text-[#C2410C] flex items-center justify-center mx-auto">
                      {sourceUrl ? <Link2 className="w-5 h-5" /> : <ImageIcon className="w-5 h-5" />}
                    </div>
                    <p className="text-[11px] font-bold text-[#78350F]">
                      {sourceUrl ? "Linked Document Ready" : "Upload, Camera, or Link"}
                    </p>
                  </div>
                )}

                {canCropPrimary && (
                  <button
                    type="button"
                    disabled={isScanning || isPreparingCrop}
                    onClick={handleOpenPrimaryCrop}
                    title="Crop card thumbnail"
                    aria-label="Crop card thumbnail"
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 hover:bg-white border border-[#FDE68A] text-[#C2410C] shadow-md flex items-center justify-center cursor-pointer active:scale-95 transition-transform disabled:opacity-50"
                  >
                    {isPreparingCrop ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Crop className="w-3.5 h-3.5" strokeWidth={2.1} />
                    )}
                  </button>
                )}
              </div>

              {/* Group Vault Banner */}
              {hasSelectedVault && ownershipType === "family_shared" && selectedFamily && (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80">
                  <div className="flex items-center gap-2 min-w-0">
                    <MemberAvatarStack
                      members={selectedFamily.members_preview}
                      count={selectedFamily.members_count}
                      type="family"
                      size="xs"
                      theme="amber"
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#451A03] truncate block">
                        {selectedFamily.name}
                      </span>
                      <span className="text-[10px] font-medium text-[#9A3412] block">
                        Shared Group &bull; {selectedFamily.members_count || 1} members
                      </span>
                    </div>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-[#C2410C] shrink-0" />
                </div>
              )}

              {/* Summary Key-Value Rows */}
              <div className="space-y-2 text-xs pt-1 divide-y divide-[#FEF3C7]">
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[#9A6B4C] font-medium">Holder</span>
                  <span className="font-bold text-[#451A03] truncate">{holderName || "—"}</span>
                </div>
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[#9A6B4C] font-medium">ID Number</span>
                  <span className="font-bold font-mono text-[#451A03] truncate">
                    {maskedNumber || "—"}
                  </span>
                </div>
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[#9A6B4C] font-medium">Expiry Date</span>
                  <span className="font-bold text-[#C2410C]">
                    {expiryDate ? formatDocumentDate(expiryDate) : "Lifetime / Optional"}
                  </span>
                </div>
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[#9A6B4C] font-medium">Alerts</span>
                  <span className="font-bold text-[#9A3412] truncate">{reminderChipsLabel}</span>
                </div>
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[#9A6B4C] font-medium">Alert Time</span>
                  <span className="font-bold text-[#451A03]">
                    {reminderDays.length === 0
                      ? "Disabled"
                      : formatReminderTimeDisplay(
                          isUsingDefaultReminderTime ? userDefaultReminderTime : reminderTime
                        )}
                  </span>
                </div>
              </div>

              {populatedMetadataList.length > 0 && (
                <div className="pt-2 border-t border-amber-100 space-y-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#9A6B4C] block">
                    Extracted Details
                  </span>
                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {populatedMetadataList.slice(0, 5).map((item) => (
                      <div key={item.label} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#9A6B4C] font-medium truncate">{item.label}</span>
                        <span className="font-bold text-[#451A03] truncate max-w-[140px]">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Document Preview Modal */}
      {isPreviewModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Document preview"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-popup-backdrop select-none"
          onClick={() => setIsPreviewModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-[#FCE8B8] shadow-2xl w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden animate-sheet-up"
          >
            <div className="card-gradient-amber px-5 py-3.5 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black truncate">
                  {title.trim() || "Document Preview"}
                </h3>
                <p className="text-[11px] text-amber-100 truncate">
                  {maskedNumber ? `ID: ${maskedNumber}` : presetMeta.label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPreviewModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#FFFDF8]">
              {previewSource === "staged" && stagedFiles.length > 1 && (
                <ScrollFadeRow className="flex items-center gap-1.5 pb-1">
                  {stagedFiles.map((f, idx) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPreviewSelectedIdx(idx)}
                      className={cn(
                        "px-3 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap cursor-pointer",
                        previewSelectedIdx === idx
                          ? "bg-[#EA580C] text-white border-[#C2410C]"
                          : "bg-white text-[#78350F] border-[#FCE8B8]"
                      )}
                    >
                      {(DOC_FILE_ROLE_OPTIONS.find((o) => o.value === f.role)?.label || f.role).toUpperCase()} ({idx + 1})
                    </button>
                  ))}
                </ScrollFadeRow>
              )}

              {previewSource === "existing" && existingFiles.length > 1 && (
                <ScrollFadeRow className="flex items-center gap-1.5 pb-1">
                  {existingFiles.map((f, idx) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setPreviewSelectedIdx(idx);
                        loadEditPreviewForIdx(idx);
                      }}
                      className={cn(
                        "px-3 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap cursor-pointer",
                        previewSelectedIdx === idx
                          ? "bg-[#EA580C] text-white border-[#C2410C]"
                          : "bg-white text-[#78350F] border-[#FCE8B8]"
                      )}
                    >
                      {(DOC_FILE_ROLE_OPTIONS.find((o) => o.value === f.file_role)?.label || f.file_role).toUpperCase()} ({idx + 1})
                    </button>
                  ))}
                </ScrollFadeRow>
              )}

              {activePreviewStaged ? (
                <div className="rounded-2xl border border-amber-200/80 bg-white overflow-hidden">
                  {isPdfDocumentFile(activePreviewStaged.file) ? (
                    <iframe
                      src={activePreviewStaged.objectUrl}
                      title={activePreviewStaged.file.name}
                      className="w-full h-[380px] sm:h-[460px] border-0"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activePreviewStaged.objectUrl}
                      alt={activePreviewStaged.file.name}
                      className="w-full max-h-[460px] object-contain mx-auto"
                    />
                  )}
                </div>
              ) : isEditMode && activePreviewExisting ? (
                <div className="rounded-2xl border border-amber-200/80 bg-white min-h-[280px] flex items-center justify-center overflow-hidden">
                  {isLoadingEditPreview ? (
                    <div className="flex items-center gap-2 text-xs font-bold text-[#946010]">
                      <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
                      <span>Decrypting file safely...</span>
                    </div>
                  ) : editPreviewBlobUrl ? (
                    activePreviewExisting.mime_type === "application/pdf" ? (
                      <iframe
                        src={editPreviewBlobUrl}
                        title={activePreviewExisting.original_filename}
                        className="w-full h-[420px] border-0"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={editPreviewBlobUrl}
                        alt={activePreviewExisting.original_filename}
                        className="w-full max-h-[460px] object-contain"
                      />
                    )
                  ) : (
                    <p className="text-xs font-semibold text-slate-400">Preview unavailable</p>
                  )}
                </div>
              ) : sourceUrl ? (
                <div className="rounded-2xl border border-amber-200/80 bg-white p-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-[#C2410C] flex items-center justify-center mx-auto">
                    <Link2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-[#451A03]">
                      {linkWebMeta?.title || "Linked Document URL"}
                    </p>
                    <p className="text-xs text-slate-500 break-all mt-1">{sourceUrl}</p>
                  </div>
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 px-4 rounded-xl btn-gradient-amber text-white text-xs font-bold items-center gap-1.5"
                  >
                    <span>Open Original Link</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-amber-200 bg-white p-8 text-center space-y-2">
                  <ImageIcon className="w-8 h-8 text-amber-400 mx-auto" />
                  <p className="text-xs font-bold text-[#78350F]">No document uploaded yet</p>
                  <p className="text-[11px] text-slate-500">
                    Use Camera, Images/PDF, or Add from a link on Step 1 to preview your document.
                  </p>
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-amber-100 bg-white flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsPreviewModalOpen(false)}
                className="h-9 px-5 rounded-xl btn-gradient-amber text-white text-xs font-extrabold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Page Camera Document Scanner Modal */}
      {isCameraScannerOpen && (
        <CameraScannerModal
          isOpen={isCameraScannerOpen}
          theme="amber"
          title="Camera Document Scanner"
          subtitle="Snap front & back or multiple pages — auto-reads fields locally"
          scanButtonLabel="Add & Auto-Scan"
          onClose={() => setIsCameraScannerOpen(false)}
          scanStatus={scanStatus}
          scanError={scanError}
          onScanPages={async (files) => {
            await processIncomingFiles(files);
            setIsCameraScannerOpen(false);
          }}
        />
      )}

      {/* Crop Modal */}
      {cropTarget && (
        <DocumentCropModal
          imageSrc={cropTarget.src}
          fileName={cropTarget.name}
          onCancel={() => setCropTarget(null)}
          onApply={handleApplyCrop}
        />
      )}

      {/* Inline Create Doc Group Modal */}
      {isCreateGroupOpen && (
        <CreateGroupModal
          isOpen={isCreateGroupOpen}
          defaultFeature="document"
          onClose={() => setIsCreateGroupOpen(false)}
          onCreated={async (created) => {
            await refreshWorkspaces(true);
            if (normalizeGroupFeatures(created.features).includes("document")) {
              setHasSelectedVault(true);
              setOwnershipType("family_shared");
              setFamilyId(created.id);
              clearError("vault");
              setIsShareMenuOpen(false);
            }
          }}
        />
      )}
      {/* Unified Delete Confirmation for Existing Saved File in Edit Mode */}
      <DeleteConfirmationModal
        isOpen={Boolean(confirmDeleteExistingFile)}
        onClose={() => setConfirmDeleteExistingFile(null)}
        onConfirm={async () => {
          if (!editId || !confirmDeleteExistingFile) return;
          const target = confirmDeleteExistingFile;
          setDeletingExistingFileId(target.id);
          try {
            await documentService.deleteFile(editId, target.id);
            setExistingFiles((prev) => prev.filter((item) => item.id !== target.id));
            setConfirmDeleteExistingFile(null);
            showToast("Attachment removed");
          } catch {
            showToast("Could not remove attachment");
          } finally {
            setDeletingExistingFileId(null);
          }
        }}
        theme="amber"
        title="Remove Attachment?"
        description={
          <>
            Remove{" "}
            <strong className="text-[#451A03] font-bold">
              {confirmDeleteExistingFile?.original_filename || "this file"}
            </strong>{" "}
            from your encrypted document? This permanently deletes the stored copy.
          </>
        }
        confirmLabel="Yes, Remove File"
        isDeleting={Boolean(deletingExistingFileId)}
      />

      {/* Unified Refined Amber Success Overlay */}
      {successOverlay && (
        <MyVelloSuccessOverlay
          theme="amber"
          headline={
            successOverlay.isEdit
              ? "Document Updated!"
              : "Document Encrypted!"
          }
          subtitle={successOverlay.title}
          caption={successOverlay.masked}
          durationMs={1900}
          onComplete={() => {
            const target = successOverlay.redirectTo;
            setSuccessOverlay(null);
            router.replace(target);
          }}
        />
      )}
    </DashboardLayout>
  );
}
