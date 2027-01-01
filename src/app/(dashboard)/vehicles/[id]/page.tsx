"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  Lock,
  ShieldCheck,
  Clock,
  Car,
  Bike,
  Truck,
  AlertCircle,
  Fuel,
  MapPin,
  XCircle,
} from "lucide-react";
import {
  ChevronLeft,
  X,
  Pencil,
  MoreHorizontal,
  Archive,
  RotateCcw,
  Trash2,
  Upload,
  Eye,
  EyeOff,
  Download,
  Share2,
  Link2,
  Plus,
  Loader2,
  Users,
  Copy,
  Check,
  Camera,
  Calendar,
  RefreshCw,
} from "@/components/icons/SolarIcons";
import { DeleteConfirmationModal } from "@/components/common/DeleteConfirmationModal";
import { StatusMenuPortal } from "@/components/common/StatusMenuPortal";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { VehicleNumberPlate } from "@/components/vehicles/VehicleNumberPlate";
import { VehiclePhotoPickerModal } from "@/components/vehicles/VehiclePhotoPickerModal";
import {
  VehicleShareDownloadModal,
  type VehicleShareModalAction,
} from "@/components/vehicles/VehicleShareDownloadModal";
import { VehicleInspectionViewer } from "@/components/vehicles/VehicleInspectionViewer";
import { VehiclePaperUploadSheet } from "@/components/vehicles/VehiclePaperUploadSheet";
import { VehicleDocumentThumbnail } from "@/components/vehicles/VehicleDocumentThumbnail";
import { vehicleService } from "@/services/vehicleService";
import {
  dedupeRequest,
  getQuickCache,
  listenQuickSync,
  setQuickCache,
  shouldRefetchOnFocus,
} from "@/lib/quickSync";
import { autoFetchAndCutoutVehicleImage } from "@/lib/vehicles/autoCarImage";
import { buildVehicleThumbnailGradient } from "@/lib/vehicles/tintGradient";
import { useToast } from "@/context/ToastContext";
import { useAppNavigation } from "@/context/NavigationContext";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderDaysSummary,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import {
  VEHICLE_CLASS_META,
  VEHICLE_DOC_META,
  formatVehicleDate,
  getVehicleDisplayTitle,
} from "@/lib/vehicles/presets";
import type {
  Vehicle,
  VehicleDocType,
  VehicleDocumentItem,
} from "@/types/vehicle";
import { ScrollFadeRow } from "@/components/common/ScrollFadeRow";
import { cn } from "@/lib/utils";

type DetailTab = "documents" | "specs" | "history";

const DOC_CYCLE_DAYS: Partial<Record<VehicleDocType, number>> = {
  rc: 365 * 15,
  insurance: 365,
  puc: 180,
  fitness: 730,
  permit: 365 * 5,
  tax: 365,
};

function getExpiryDateForDocType(vehicle: Vehicle, docType: VehicleDocType): string | null {
  switch (docType) {
    case "rc":
      return vehicle.rc_valid_upto ?? null;
    case "insurance":
      return vehicle.insurance_valid_upto ?? null;
    case "puc":
      return vehicle.puc_valid_upto ?? null;
    case "fitness":
      return vehicle.fitness_valid_upto ?? null;
    case "permit":
      return vehicle.permit_valid_upto ?? null;
    case "tax":
      return vehicle.tax_valid_upto ?? null;
    default:
      return null;
  }
}

function CircularProgressRing({
  percent,
  size = 52,
  stroke = 4.5,
  strokeColor,
  trackColor = "#FCEEF1",
  children,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  strokeColor: string;
  trackColor?: string;
  children?: React.ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}

function computeValidityStats(dateStr: string | null, cycleDays: number) {
  if (!dateStr) {
    return {
      status: "missing" as const,
      centerText: "—",
      subLabel: "Add date",
      pct: 0,
      strokeColor: "#CBD5E1",
      trackColor: "#F1F5F9",
      textClass: "text-slate-400",
      cardClass: "border-slate-200/80 hover:border-[#F7E5E9]",
    };
  }

  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) {
    return {
      status: "missing" as const,
      centerText: "—",
      subLabel: "Invalid",
      pct: 0,
      strokeColor: "#CBD5E1",
      trackColor: "#F1F5F9",
      textClass: "text-slate-400",
      cardClass: "border-slate-200/80",
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const shortText =
    days < 0
      ? Math.abs(days) >= 365
        ? `-${Math.floor(Math.abs(days) / 365)}y`
        : Math.abs(days) >= 30
        ? `-${Math.floor(Math.abs(days) / 30)}m`
        : `${days}d`
      : days === 0
      ? "0d"
      : days < 30
      ? `${days}d`
      : days < 365
      ? `${Math.floor(days / 30)}m`
      : `${Math.floor(days / 365)}y`;

  if (days < 0) {
    return {
      status: "expired" as const,
      centerText: shortText,
      subLabel: "Expired",
      pct: 100,
      strokeColor: "#E11D48",
      trackColor: "#FFE4E6",
      textClass: "text-rose-700",
      cardClass: "border-rose-200 bg-rose-50/25 hover:border-rose-300",
    };
  }

  const pct = Math.max(10, Math.min(100, Math.round((days / cycleDays) * 100)));
  if (days <= 30) {
    return {
      status: "soon" as const,
      centerText: shortText,
      subLabel: "Expiring Soon",
      pct,
      strokeColor: "#D97706",
      trackColor: "#FEF3C7",
      textClass: "text-amber-800",
      cardClass: "border-amber-200 bg-amber-50/25 hover:border-amber-300",
    };
  }

  return {
    status: "valid" as const,
    centerText: shortText,
    subLabel: formatVehicleDate(dateStr),
    pct,
    strokeColor: "#059669",
    trackColor: "#D1FAE5",
    textClass: "text-emerald-700",
    cardClass: "border-[#F7E5E9] hover:border-[#881337]/35",
  };
}

function maskValue(value: string, visibleEnd = 4): string {
  const clean = value.trim();
  if (clean.length <= visibleEnd) return clean;
  return `${"•".repeat(Math.min(8, clean.length - visibleEnd))}${clean.slice(-visibleEnd)}`;
}

function formatFuelLabel(raw?: string | null): string | null {
  if (!raw?.trim()) return null;
  const acronyms = new Set(["CNG", "LPG", "EV", "PHEV", "BEV", "HEV"]);
  return raw
    .trim()
    .split(/(\s+|\/|-)/)
    .map((part) => {
      if (!part || /^(\s+|\/|-)$/.test(part)) return part;
      const upper = part.toUpperCase();
      if (acronyms.has(upper)) return upper;
      return upper.charAt(0) + upper.slice(1).toLowerCase();
    })
    .join("");
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function pickValidIsoDate(...candidates: Array<string | null | undefined>): string | undefined {
  for (const raw of candidates) {
    const clean = typeof raw === "string" ? raw.trim() : "";
    if (clean && ISO_DATE_RE.test(clean)) return clean;
  }
  return undefined;
}

function isMaskedIdentityValue(val?: string | null): boolean {
  return Boolean(val && /[*•]{2,}|X{4,}/i.test(val));
}

function isNewerDate(nextIso: string, prevIso?: string | null): boolean {
  if (!prevIso || !ISO_DATE_RE.test(prevIso.trim())) return true;
  return nextIso > prevIso.trim();
}

/**
 * Builds the strict certificate-scoped document metadata & parent vehicle update payload
 * when uploading or renewing RC, Insurance, PUC, Fitness, Permit, or Road Tax.
 * Each certificate strictly updates ONLY the fields that belong to that certificate.
 */
function buildReuploadSyncPayload(
  vehicle: Vehicle,
  targetDocType: VehicleDocType,
  ext: Record<string, string>
): {
  expiry?: string;
  issueDate?: string;
  referenceNumber?: string;
  issuerName?: string;
  vehicleUpdates: Record<string, string | number>;
} {
  const cleanStr = (key: string) => {
    const v = ext[key];
    return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
  };

  const expiry =
    targetDocType === "insurance"
      ? pickValidIsoDate(ext.insurance_valid_upto, ext.expiry_date)
      : targetDocType === "puc"
      ? pickValidIsoDate(ext.puc_valid_upto, ext.expiry_date)
      : targetDocType === "fitness"
      ? pickValidIsoDate(ext.fitness_valid_upto, ext.expiry_date)
      : targetDocType === "permit"
      ? pickValidIsoDate(ext.permit_valid_upto, ext.expiry_date)
      : targetDocType === "tax"
      ? pickValidIsoDate(ext.tax_valid_upto, ext.expiry_date)
      : targetDocType === "rc"
      ? pickValidIsoDate(ext.rc_valid_upto, ext.fitness_valid_upto, ext.expiry_date)
      : pickValidIsoDate(ext.expiry_date);

  const issueDate = pickValidIsoDate(
    ext.issue_date,
    targetDocType === "rc" ? ext.registration_date : undefined
  );

  const referenceNumber =
    targetDocType === "insurance"
      ? cleanStr("insurance_policy_number") || cleanStr("reference_number")
      : cleanStr("reference_number");

  const issuerName =
    targetDocType === "insurance"
      ? cleanStr("insurance_provider")
      : targetDocType === "rc" ||
        targetDocType === "fitness" ||
        targetDocType === "permit" ||
        targetDocType === "tax"
      ? cleanStr("rto_office")
      : undefined;

  const vehicleUpdates: Record<string, string | number> = {};

  switch (targetDocType) {
    case "insurance": {
      if (expiry) vehicleUpdates.insurance_valid_upto = expiry;
      const provider = cleanStr("insurance_provider");
      const policyNo = cleanStr("insurance_policy_number") || cleanStr("reference_number");
      if (provider) vehicleUpdates.insurance_provider = provider;
      if (policyNo) vehicleUpdates.insurance_policy_number = policyNo;
      break;
    }

    case "puc": {
      if (expiry) vehicleUpdates.puc_valid_upto = expiry;
      break;
    }

    case "fitness": {
      if (expiry) vehicleUpdates.fitness_valid_upto = expiry;
      // For private vehicles renewing RC via Fitness after 15 years, also keep RC validity synced
      if (!vehicle.is_commercial && expiry && isNewerDate(expiry, vehicle.rc_valid_upto)) {
        vehicleUpdates.rc_valid_upto = expiry;
      }
      break;
    }

    case "permit": {
      if (expiry) vehicleUpdates.permit_valid_upto = expiry;
      const permitType = cleanStr("permit_type");
      if (permitType) vehicleUpdates.permit_type = permitType;
      break;
    }

    case "tax": {
      if (expiry) vehicleUpdates.tax_valid_upto = expiry;
      break;
    }

    case "rc": {
      if (expiry) vehicleUpdates.rc_valid_upto = expiry;
      const fitDate = pickValidIsoDate(ext.fitness_valid_upto);
      if (fitDate) vehicleUpdates.fitness_valid_upto = fitDate;

      const rcSpecFields: Array<{ key: keyof Vehicle; extKey: string; sensitive?: boolean }> = [
        { key: "registration_date", extKey: "registration_date" },
        { key: "owner_name", extKey: "owner_name" },
        { key: "financier_name", extKey: "financier_name" },
        { key: "chassis_number", extKey: "chassis_number", sensitive: true },
        { key: "engine_number", extKey: "engine_number", sensitive: true },
        { key: "rto_office", extKey: "rto_office" },
        { key: "fuel_type", extKey: "fuel_type" },
        { key: "color", extKey: "color" },
        { key: "maker", extKey: "maker" },
        { key: "model", extKey: "model" },
        { key: "variant", extKey: "variant" },
      ];

      for (const field of rcSpecFields) {
        const val =
          field.extKey === "registration_date"
            ? pickValidIsoDate(ext[field.extKey])
            : cleanStr(field.extKey);
        if (!val) continue;

        const existingRaw = vehicle[field.key];
        const existingStr = typeof existingRaw === "string" ? existingRaw.trim() : "";
        if (
          field.sensitive &&
          existingStr &&
          !isMaskedIdentityValue(existingStr) &&
          isMaskedIdentityValue(val)
        ) {
          continue;
        }
        vehicleUpdates[field.extKey] = val;
      }

      const yearStr = cleanStr("manufacture_year");
      if (yearStr && /^\d{4}$/.test(yearStr)) {
        const yr = Number(yearStr);
        if (yr >= 1960 && yr <= 2035) {
          vehicleUpdates.manufacture_year = yr;
        }
      }
      break;
    }

    default:
      break;
  }

  return {
    expiry,
    issueDate,
    referenceNumber,
    issuerName,
    vehicleUpdates,
  };
}

export default function VehicleDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const { goBack } = useAppNavigation();
  const vehicleId = Number(params.id);

  const initialTabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<DetailTab>(
    initialTabParam === "specs"
      ? "specs"
      : initialTabParam === "history"
      ? "history"
      : "documents"
  );
  const [nowMs] = useState(() => Date.now());

  const [vehicle, setVehicle] = useState<Vehicle | null>(() =>
    !Number.isNaN(vehicleId) ? getQuickCache<Vehicle>(`vehicle_detail:${vehicleId}`) ?? null : null
  );
  const [isLoading, setIsLoading] = useState(() =>
    !Number.isNaN(vehicleId) ? !getQuickCache<Vehicle>(`vehicle_detail:${vehicleId}`) : true
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const lastFetchAtRef = useRef<number>(0);
  const autoPhotoAttemptedRef = useRef<number | null>(null);
  const [isPopupExiting, setIsPopupExiting] = useState(false);

  // Header & modal states
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isPhotoPickerOpen, setIsPhotoPickerOpen] = useState(false);
  const [isAutoFetchingPhoto, setIsAutoFetchingPhoto] = useState(false);
  const [shareAction, setShareAction] = useState<{
    action: VehicleShareModalAction;
    docType?: VehicleDocType;
    docId?: number;
    title?: string;
  } | null>(null);
  const [isCopyingLink, setIsCopyingLink] = useState(false);
  const [isLinkCopied, setIsLinkCopied] = useState(false);

  // Sensitive data reveal & copy
  const [revealSensitive, setRevealSensitive] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Upload state (supports multi-file selection + Camera / Images-PDF / Add from a link sheet)
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [uploadSheetConfig, setUploadSheetConfig] = useState<{
    docType: VehicleDocType;
    mode: "append" | "replace";
  } | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docTypeMismatch, setDocTypeMismatch] = useState<{
    files: File[];
    mode: "append" | "replace";
    selectedType: VehicleDocType;
    detectedType: VehicleDocType;
    extracted: Record<string, string>;
    customTitle?: string;
  } | null>(null);

  // Manage Files Sheet (for viewing/editing multiple photos/PDFs under one certificate)
  const [manageDocType, setManageDocType] = useState<VehicleDocType | null>(null);

  // Delete Doc Modal & Dedicated Paper / MVD Full-Screen Viewer
  const [deleteDocsTarget, setDeleteDocsTarget] = useState<{
    docs: VehicleDocumentItem[];
    label: string;
  } | null>(null);
  const [isDeletingDoc, setIsDeletingDoc] = useState(false);
  const [viewerScope, setViewerScope] = useState<{
    mode: "mvd" | "paper";
    docs: VehicleDocumentItem[];
    initialDocId?: number | null;
    headerTitle?: string;
  } | null>(null);

  const openMvdViewer = useCallback((docs: VehicleDocumentItem[]) => {
    if (docs.length === 0) return;
    setViewerScope({
      mode: "mvd",
      docs,
      initialDocId: null,
    });
  }, []);

  const openCertificateViewer = useCallback(
    (docs: VehicleDocumentItem[], headerTitle: string, initialDocId?: number | null) => {
      if (docs.length === 0) return;
      setViewerScope({
        mode: "paper",
        docs,
        initialDocId: initialDocId ?? docs[0]?.id ?? null,
        headerTitle,
      });
    },
    []
  );

  const loadVehicle = useCallback(async (isSilent = false, forceFresh = false) => {
    if (!vehicleId || Number.isNaN(vehicleId)) {
      setErrorMsg("Invalid vehicle ID.");
      setIsLoading(false);
      return;
    }
    const cacheKey = `vehicle_detail:${vehicleId}`;
    const cached = getQuickCache<Vehicle>(cacheKey);
    if (cached && !isSilent && !forceFresh) {
      setVehicle(cached);
      setIsLoading(false);
    }
    try {
      const data = forceFresh
        ? await vehicleService.getVehicle(vehicleId)
        : await dedupeRequest(cacheKey, () => vehicleService.getVehicle(vehicleId));
      setQuickCache(cacheKey, data);
      lastFetchAtRef.current = Date.now();
      setVehicle(data);
    } catch {
      if (!cached) {
        setErrorMsg("Vehicle not found or access denied.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [vehicleId]);

  useEffect(() => {
    loadVehicle();
  }, [loadVehicle]);

  useEffect(() => {
    const unsub = listenQuickSync(["vehicles"], () => {
      if (Date.now() - lastFetchAtRef.current < 400) return;
      void loadVehicle(true);
    });
    const onFocus = () => {
      if (!shouldRefetchOnFocus(lastFetchAtRef.current, 20_000)) return;
      void loadVehicle(true);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocus);
    };
  }, [loadVehicle]);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "specs" || tabParam === "documents") {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleClosePopup = useCallback(() => {
    if (isPopupExiting) return;
    setIsPopupExiting(true);
    setTimeout(() => {
      goBack({ fallback: "/vehicles" });
    }, 160);
  }, [isPopupExiting, goBack]);

  // Escape closes modals first, then the detail popup
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (deleteDocsTarget && !isDeletingDoc) {
        setDeleteDocsTarget(null);
      } else if (viewerScope) {
        setViewerScope(null);
      } else if (manageDocType) {
        setManageDocType(null);
      } else if (uploadSheetConfig) {
        setUploadSheetConfig(null);
      } else if (shareAction) {
        setShareAction(null);
      } else if (isDeleteOpen && !isDeleting) {
        setIsDeleteOpen(false);
      } else if (isPhotoPickerOpen) {
        setIsPhotoPickerOpen(false);
      } else if (isMoreOpen) {
        setIsMoreOpen(false);
      } else {
        handleClosePopup();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteDocsTarget, isDeletingDoc, viewerScope, manageDocType, uploadSheetConfig, shareAction, isDeleteOpen, isDeleting, isPhotoPickerOpen, isMoreOpen, handleClosePopup]);

  // Close More popover is handled by StatusMenuPortal (outside-click, Escape, resize)

  const vehicleIdLoaded = vehicle?.id ?? null;
  const vehicleImageUrl = vehicle?.image_url ?? null;
  const vehicleMaker = vehicle?.maker ?? null;
  const vehicleModel = vehicle?.model ?? null;
  const vehicleVariant = vehicle?.variant ?? null;
  const vehicleColor = vehicle?.color ?? null;
  const vehicleYear = vehicle?.manufacture_year ?? null;
  const vehicleClass = vehicle?.vehicle_class ?? undefined;

  // Silent auto-fetch ONCE per vehicle if it has no cutout image yet
  useEffect(() => {
    if (!vehicleIdLoaded || vehicleImageUrl || !vehicleMaker || !vehicleModel) return;
    if (autoPhotoAttemptedRef.current === vehicleIdLoaded) return;
    autoPhotoAttemptedRef.current = vehicleIdLoaded;
    let cancelled = false;
    const run = async () => {
      setIsAutoFetchingPhoto(true);
      const res = await autoFetchAndCutoutVehicleImage({
        maker: vehicleMaker,
        model: vehicleModel,
        variant: vehicleVariant,
        color: vehicleColor,
        year: vehicleYear,
        vehicleClass,
        vehicleId: vehicleIdLoaded,
      });
      if (!cancelled) {
        if (res?.imageUrl) {
          setVehicle((prev) => {
            if (!prev) return prev;
            const next = {
              ...prev,
              image_url: res.imageUrl,
              dominant_tint: res.dominantTint ?? prev.dominant_tint,
              catalog_image_slug: res.slug ?? prev.catalog_image_slug,
            };
            setQuickCache(`veh_detail:${prev.id}`, next);
            return next;
          });
        }
        setIsAutoFetchingPhoto(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [vehicleIdLoaded, vehicleImageUrl, vehicleMaker, vehicleModel, vehicleVariant, vehicleColor, vehicleYear, vehicleClass]);

  const handleCopyText = async (key: string, value?: string | null) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast("Copied to clipboard");
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1800);
    } catch {
      showToast("Failed to copy");
    }
  };

  const handleCopyShareLink = async () => {
    if (!vehicle || isCopyingLink) return;
    setIsCopyingLink(true);
    try {
      const data = await vehicleService.createShareLink(vehicle.id, {
        expires_in_minutes: 1440,
      });
      await navigator.clipboard?.writeText(data.share_url);
      setIsLinkCopied(true);
      const expLabel = new Date(data.expires_at).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
      showToast(`Secure link copied (expires ${expLabel})`);
      loadVehicle(true, true);
      setTimeout(() => setIsLinkCopied(false), 2500);
    } catch {
      showToast("Failed to copy share link");
    } finally {
      setIsCopyingLink(false);
    }
  };

  const handleRevokeShareLink = async (shareId: number) => {
    if (!vehicle) return;
    try {
      await vehicleService.revokeShareLink(vehicle.id, shareId);
      showToast("Share link revoked");
      loadVehicle(true, true);
    } catch {
      showToast("Could not revoke link");
    }
  };

  const handleArchiveToggle = async () => {
    if (!vehicle) return;
    setIsArchiving(true);
    setIsMoreOpen(false);
    try {
      await vehicleService.archiveVehicle(vehicle.id);
      showToast(vehicle.status === "archived" ? "Vehicle restored" : "Vehicle archived");
      loadVehicle();
    } catch {
      showToast("Failed to update status");
    } finally {
      setIsArchiving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!vehicle) return;
    setIsDeleting(true);
    try {
      await vehicleService.deleteVehicle(vehicle.id);
      showToast("Vehicle permanently removed");
      router.push("/vehicles");
    } catch {
      showToast("Failed to delete vehicle");
      setIsDeleting(false);
    }
  };

  const triggerUpload = (docType: VehicleDocType, mode: "append" | "replace" = "append") => {
    setUploadSheetConfig({ docType, mode });
  };

  const performDocUpload = async (
    files: File[],
    targetDocType: VehicleDocType,
    mode: "append" | "replace" = "append",
    extraMeta?: {
      expiry?: string;
      issueDate?: string;
      referenceNumber?: string;
      issuerName?: string;
      vehicleUpdates?: Record<string, string | number>;
    },
    customTitle?: string
  ) => {
    if (!vehicle || files.length === 0) return;
    setIsUploadingDoc(true);
    try {
      const expiry = extraMeta?.expiry || getExpiryDateForDocType(vehicle, targetDocType) || undefined;
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx];
        const fallbackTitle =
          targetDocType === "other" && file.name
            ? file.name.replace(/\.[^.]+$/, "")
            : `${VEHICLE_DOC_META[targetDocType].shortLabel} — ${vehicle.formatted_plate}`;
        await vehicleService.uploadDocument(vehicle.id, {
          doc_type: targetDocType,
          file,
          title: customTitle || fallbackTitle,
          issue_date: extraMeta?.issueDate,
          expiry_date: expiry,
          reference_number: extraMeta?.referenceNumber,
          issuer_name: extraMeta?.issuerName,
          // When replacing/renewing, only the first file replaces previous current copies;
          // any additional files in the same batch attach alongside it.
          replace_existing: mode === "replace" && idx === 0,
        });
      }

      const updates = extraMeta?.vehicleUpdates;
      const updatedCount = updates ? Object.keys(updates).length : 0;
      const fileCountNote = files.length > 1 ? ` (${files.length} files)` : "";
      if (updates && updatedCount > 0) {
        const updatedVehicle = await vehicleService.updateVehicle(vehicle.id, updates);
        setVehicle(updatedVehicle);
        setQuickCache(`vehicle_detail:${vehicle.id}`, updatedVehicle);
        showToast(
          `${VEHICLE_DOC_META[targetDocType].shortLabel}${fileCountNote} saved & vehicle details updated!`
        );
      } else {
        showToast(
          `${customTitle || VEHICLE_DOC_META[targetDocType].shortLabel}${fileCountNote} encrypted & saved!`
        );
      }
      await loadVehicle(true, true);
    } catch {
      showToast("Failed to upload document");
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleFilesSubmitted = async (
    rawFiles: File[],
    targetDocType: VehicleDocType,
    activeMode: "append" | "replace",
    customTitle?: string
  ) => {
    if (rawFiles.length === 0 || !vehicle) return;
    const files = rawFiles.slice(0, 8);
    setIsUploadingDoc(true);

    try {
      const classMeta = VEHICLE_CLASS_META[vehicle.vehicle_class];
      if (classMeta.mandatoryDocs.includes(targetDocType)) {
        try {
          const analysis = await vehicleService.analyzeVehicleDocuments(files);
          const ext = analysis.extracted || {};
          const rawDetected = (ext.doc_type || "").toLowerCase() as VehicleDocType;
          const isValidDetected =
            rawDetected &&
            rawDetected !== "other" &&
            Object.prototype.hasOwnProperty.call(VEHICLE_DOC_META, rawDetected);

          if (isValidDetected && rawDetected !== targetDocType) {
            setDocTypeMismatch({
              files,
              mode: activeMode,
              selectedType: targetDocType,
              detectedType: rawDetected,
              extracted: ext,
              customTitle,
            });
            setIsUploadingDoc(false);
            return;
          }

          const synced = buildReuploadSyncPayload(vehicle, targetDocType, ext);
          await performDocUpload(files, targetDocType, activeMode, synced, customTitle);
          return;
        } catch {
          // Graceful fallback when AI scan unavailable
        }
      }

      await performDocUpload(files, targetDocType, activeMode, undefined, customTitle);
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleConfirmDeleteDocs = async () => {
    if (!vehicle || !deleteDocsTarget || isDeletingDoc) return;
    setIsDeletingDoc(true);
    try {
      for (const doc of deleteDocsTarget.docs) {
        await vehicleService.deleteDocument(vehicle.id, doc.id);
      }
      showToast(
        deleteDocsTarget.docs.length > 1
          ? `${deleteDocsTarget.docs.length} files deleted`
          : "Document deleted"
      );
      setDeleteDocsTarget(null);
      await loadVehicle(true, true);
    } catch {
      showToast("Failed to delete document");
    } finally {
      setIsDeletingDoc(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout hideHeader isPopup>
        <div className="relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-8 pb-10 space-y-3.5 sm:space-y-5 animate-pulse">
          {/* Top Bar Skeleton */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="lg:hidden w-10 h-10 rounded-[14px] bg-[#F7E5E9]/80" />
              <div className="h-6 w-28 sm:w-36 rounded-lg bg-[#F2CBD5]/60" />
            </div>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-[14px] bg-[#F2CBD5]/60" />
              <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-[#F7E5E9]" />
              <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-[#F7E5E9]" />
              <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-[#F7E5E9]" />
              <div className="w-10 h-10 rounded-[14px] bg-white/90 border border-[#F7E5E9]" />
            </div>
          </div>

          {/* Showroom Hero Card Skeleton */}
          <div className="bg-white rounded-[24px] border border-[#F7E5E9] overflow-hidden p-0 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-0 sm:gap-5">
            <div className="w-full sm:w-44 h-52 sm:h-28 rounded-none sm:rounded-[20px] bg-gradient-to-b from-[#FDF6F7] to-[#F7DCE2]/75 shrink-0" />
            <div className="px-4 pt-4 pb-4 sm:p-0 flex-1 flex flex-col items-center sm:items-start gap-2.5">
              <div className="h-6 w-44 sm:w-60 rounded-lg bg-[#F7E5E9]" />
              <div className="h-7 w-36 rounded-md bg-[#FCEEF1]" />
              <div className="w-full sm:w-56 pt-2.5 mt-1 border-t border-[#FCEEF1] sm:border-0 sm:pt-0 sm:mt-0 flex items-center justify-center sm:justify-start gap-4">
                <div className="h-3.5 w-14 rounded bg-[#FCEEF1]" />
                <div className="h-3.5 w-12 rounded bg-[#FCEEF1]" />
                <div className="h-3.5 w-12 rounded bg-[#FCEEF1]" />
              </div>
            </div>
          </div>

          {/* 3 Validity Progress Rings Skeleton */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="bg-white rounded-[16px] sm:rounded-[18px] border border-[#F7E5E9] p-3 flex flex-col sm:flex-row items-center gap-2"
              >
                <div className="w-11 h-11 rounded-full bg-[#FCEEF1] shrink-0" />
                <div className="w-full flex flex-col items-center sm:items-start gap-1.5">
                  <div className="h-3 w-12 rounded bg-[#F7E5E9]" />
                  <div className="h-2.5 w-16 rounded bg-[#FCEEF1]" />
                  <div className="h-2 w-10 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>

          {/* Unified 2-Tab Vehicle Papers Card Skeleton */}
          <div className="bg-white rounded-[24px] border border-[#F7E5E9] overflow-hidden">
            <div className="px-4 sm:px-6 pt-3.5 pb-3 border-b border-[#FCEEF1] flex items-center gap-2">
              <div className="h-7 w-32 rounded-full bg-[#FCEEF1]" />
              <div className="h-7 w-24 rounded-full bg-slate-100" />
            </div>
            <div className="p-3.5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-[20px] border border-[#F7E5E9] bg-[#FDF6F7]/50 p-3.5 space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-11 h-11 rounded-[14px] bg-[#FCEEF1] shrink-0" />
                    <div className="flex-1 space-y-1.5 pt-0.5">
                      <div className="h-3.5 w-36 rounded bg-[#F7E5E9]" />
                      <div className="h-3 w-24 rounded bg-[#FCEEF1]" />
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-[#FCEEF1] flex items-center gap-1.5">
                    <div className="h-8.5 flex-1 rounded-full bg-[#FCEEF1]" />
                    <div className="w-8.5 h-8.5 rounded-full bg-[#FDF6F7] border border-[#F7E5E9]" />
                    <div className="w-8.5 h-8.5 rounded-full bg-[#FDF6F7] border border-[#F7E5E9]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (errorMsg || !vehicle) {
    return (
      <DashboardLayout hideHeader isPopup>
        <div className="w-full max-w-2xl mx-auto px-4 pt-16 pb-16 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-black text-[#4A0D1D]">Vehicle Not Found</h1>
          <p className="text-xs sm:text-sm text-[#8F5A66]">
            {errorMsg || "This vehicle could not be loaded."}
          </p>
          <Link
            href="/vehicles"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-gradient-maroon text-white text-xs font-extrabold"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Garage</span>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const classMeta = VEHICLE_CLASS_META[vehicle.vehicle_class];
  const displayTitle = getVehicleDisplayTitle(vehicle);
  const thumbGradient = buildVehicleThumbnailGradient(
    vehicle.dominant_tint,
    Boolean(vehicle.image_url)
  );
  const currentDocs = (vehicle.documents || []).filter((d) => d.is_current !== false);
  const mandatoryDocTypes = classMeta.mandatoryDocs;
  const extraDocs = currentDocs.filter((d) => !mandatoryDocTypes.includes(d.doc_type));
  const manageMeta = manageDocType ? VEHICLE_DOC_META[manageDocType] : null;
  const managedDocs = manageDocType
    ? currentDocs.filter((d) => d.doc_type === manageDocType)
    : [];

  const statusTone =
    vehicle.status === "archived"
      ? "bg-slate-100 text-slate-600 border-slate-200"
      : vehicle.lifecycle.urgency_status === "expired"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : vehicle.lifecycle.urgency_status === "expiring_soon"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-emerald-50 text-emerald-700 border-emerald-200";

  const statusLabel =
    vehicle.status === "archived"
      ? "Archived"
      : vehicle.lifecycle.urgency_status === "expired"
      ? "Attention Needed"
      : vehicle.lifecycle.urgency_status === "expiring_soon"
      ? "Expiring Soon"
      : "Active";

  const statusDotTone =
    vehicle.status === "archived"
      ? "bg-slate-400"
      : vehicle.lifecycle.urgency_status === "expired"
      ? "bg-rose-500"
      : vehicle.lifecycle.urgency_status === "expiring_soon"
      ? "bg-amber-500"
      : "bg-emerald-500";

  const formattedFuel = formatFuelLabel(vehicle.fuel_type);
  const mobileSpecs = [
    formattedFuel
      ? { key: "fuel", label: formattedFuel, icon: <Fuel className="w-3 h-3 text-[#881337]/65 shrink-0" strokeWidth={2.1} /> }
      : null,
    vehicle.manufacture_year
      ? { key: "year", label: String(vehicle.manufacture_year), icon: <Calendar className="w-3 h-3 text-[#881337]/65 shrink-0" /> }
      : null,
    vehicle.rto_code
      ? { key: "rto", label: vehicle.rto_code.toUpperCase(), icon: <MapPin className="w-3 h-3 text-[#881337]/65 shrink-0" strokeWidth={2.1} /> }
      : null,
  ].filter(Boolean) as Array<{ key: string; label: string; icon: React.ReactNode }>;

  const vaultLabel =
    vehicle.ownership_type === "family_shared" && vehicle.family?.name
      ? vehicle.family.name
      : "My Garage";

  const hasAnyUploadedDoc = currentDocs.length > 0;

  return (
    <DashboardLayout hideHeader isPopup>
      {/* Desktop Window-Level Top-Right Close Button (Exact match to /emis/[id]) */}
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
          aria-label="Close popup and return to Garage"
          title="Close (Esc)"
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-slate-500 hover:text-[#4A0D1D] shadow-[0_4px_16px_-4px_rgba(74,13,29,0.12)] border border-white/60 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 hover:border-[#F7E5E9]"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      {/* Main Container — Exact same max-w-[1240px] as /emis/[id] */}
      <div
        className={cn(
          "relative w-full max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(env(safe-area-inset-top,0px),0.875rem)] sm:pt-6 lg:pt-0 pb-10 space-y-3.5 sm:space-y-5 overflow-x-clip",
          isPopupExiting ? "animate-popup-exit pointer-events-none" : "animate-popup-enter"
        )}
      >
        {/* Top Bar: Back + Vault Pill | Download + Copy Link + Share + Edit + More */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={handleClosePopup}
              aria-label="Back to previous page"
              className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.14)] flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-95 touch-manipulation"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-[15px] sm:text-lg lg:text-[24px] font-black tracking-tight text-[#4A0D1D] truncate">
                {vaultLabel}
              </span>
              <span
                className={cn(
                  "hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0",
                  vehicle.ownership_type === "family_shared"
                    ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]"
                    : "bg-white/80 text-slate-600 border-slate-200/80"
                )}
              >
                {vehicle.ownership_type === "family_shared" ? (
                  <Users className="w-3 h-3 text-[#881337]" />
                ) : (
                  <Lock className="w-3 h-3 text-slate-400" />
                )}
                <span>
                  {vehicle.ownership_type === "family_shared" ? "Shared Group" : "Private"}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Inspection Mode: One-click show all papers one by one */}
            <button
              type="button"
              disabled={!hasAnyUploadedDoc}
              onClick={() => openMvdViewer(currentDocs)}
              title="Show all papers (MVD Inspection Mode)"
              aria-label="Open MVD Inspection Mode"
              className="w-10 h-10 rounded-[14px] bg-[#881337] hover:bg-[#6B0F2B] border border-[#881337] shadow-[0_4px_14px_-4px_rgba(136,19,55,0.45)] flex flex-col items-center justify-center gap-0.5 text-white transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-40"
            >
              <Eye className="w-4 h-4 stroke-[2.2]" />
              <span className="text-[7px] font-black tracking-wider leading-none">MVD</span>
            </button>

            {/* Download Icon */}
            <button
              type="button"
              disabled={!hasAnyUploadedDoc}
              onClick={() => setShareAction({ action: "download" })}
              title="Download papers (Single PDF)"
              aria-label="Download vehicle papers"
              className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)] flex items-center justify-center text-[#4A0D1D] hover:text-[#881337] transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-40"
            >
              <Download className="w-4 h-4 stroke-[2.1]" />
            </button>

            {/* Share Icon */}
            <button
              type="button"
              disabled={!hasAnyUploadedDoc}
              onClick={() => setShareAction({ action: "share" })}
              title="Share vehicle papers"
              aria-label="Share vehicle papers"
              className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)] flex items-center justify-center text-[#4A0D1D] hover:text-[#881337] transition-all cursor-pointer active:scale-95 touch-manipulation disabled:opacity-40"
            >
              <Share2 className="w-4 h-4 stroke-[2.1]" />
            </button>

            {/* Edit Button */}
            <Link
              href={`/vehicles/new?edit=${vehicle.id}`}
              title="Edit vehicle"
              aria-label="Edit vehicle"
              className="w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)] flex items-center justify-center text-[#4A0D1D] hover:text-[#881337] transition-all active:scale-95 touch-manipulation"
            >
              <Pencil className="w-4 h-4 stroke-[2.1]" />
            </Link>

            {/* More Menu (Portaled with blurred maroon backdrop, highlighted trigger & pointer arrow) */}
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMoreOpen((prev) => !prev);
                }}
                aria-label="More vehicle options"
                aria-expanded={isMoreOpen}
                title="More Actions"
                className={cn(
                  "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)] flex items-center justify-center text-[#4A0D1D] hover:text-[#881337] transition-all cursor-pointer active:scale-95 touch-manipulation",
                  isMoreOpen && "bg-[#FAE6EB] border-[#EDB7C4] text-[#4A0D1D]"
                )}
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              <StatusMenuPortal
                isOpen={isMoreOpen}
                onClose={() => setIsMoreOpen(false)}
                anchorRef={moreMenuRef}
                theme="maroon"
                widthClass="w-56"
                triggerRoundedClass="rounded-[14px]"
              >
                <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#9F6B78]">
                  Vehicle Actions
                </div>
                <button
                  type="button"
                  disabled={!hasAnyUploadedDoc || isCopyingLink}
                  onClick={() => {
                    setIsMoreOpen(false);
                    handleCopyShareLink();
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[#4A0D1D] hover:bg-[#FAE6EB]/80 flex items-center gap-2.5 cursor-pointer text-left transition-colors disabled:opacity-40 touch-manipulation"
                >
                  {isCopyingLink ? (
                    <Loader2 className="w-3.5 h-3.5 text-[#881337] animate-spin shrink-0" />
                  ) : isLinkCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5 text-[#881337] shrink-0" />
                  )}
                  <span>{isLinkCopied ? "Link Copied!" : "Copy Secure Link"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMoreOpen(false);
                    setIsPhotoPickerOpen(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[#4A0D1D] hover:bg-[#FAE6EB]/80 flex items-center gap-2.5 cursor-pointer text-left transition-colors touch-manipulation"
                >
                  <Camera className="w-3.5 h-3.5 text-[#881337] shrink-0" />
                  <span>Change Vehicle Photo</span>
                </button>
                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={handleArchiveToggle}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[#6B0F2B] hover:bg-[#FAE6EB]/80 flex items-center gap-2.5 cursor-pointer text-left transition-colors touch-manipulation"
                >
                  {vehicle.status === "archived" ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Restore Vehicle</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-3.5 h-3.5 text-[#881337] shrink-0" />
                      <span>Archive Vehicle</span>
                    </>
                  )}
                </button>
                <div className="my-1 border-t border-[#F2CBD5]/80" />
                <button
                  type="button"
                  onClick={() => {
                    setIsMoreOpen(false);
                    setIsDeleteOpen(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-100/70 flex items-center gap-2.5 cursor-pointer text-left transition-colors touch-manipulation"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>Delete Vehicle</span>
                </button>
              </StatusMenuPortal>
            </div>
          </div>
        </div>

        {/* Hero Vehicle Card (Showroom Mobile Card + Desktop EmiDetailHeroCard layout) */}
        <div className="bg-white rounded-[24px] border border-[#F7E5E9] shadow-[0_6px_26px_-8px_rgba(74,13,29,0.10)] overflow-hidden sm:overflow-visible p-0 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-0 sm:gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-0 sm:gap-5 min-w-0 flex-1">
            {/* Vehicle Cutout Showcase Box (Edge-to-edge taller showroom stage on mobile; padded inset card on sm+) */}
            <div
              style={{
                background: thumbGradient.background,
                borderColor: thumbGradient.borderColor,
              }}
              className="relative w-full sm:w-44 h-52 sm:h-28 rounded-none sm:rounded-[20px] border-b sm:border flex items-center justify-center px-5 pt-11 pb-4 sm:p-2.5 shrink-0 overflow-hidden"
            >
              {/* Mobile Top Overlay Pills (Status on left, Class + Yellow Board wrap cleanly on right) */}
              <div className="sm:hidden absolute top-3 inset-x-3 flex items-start justify-between gap-2 z-10 pointer-events-none">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shadow-[0_1px_4px_rgba(15,23,42,0.04)] shrink-0 whitespace-nowrap",
                    statusTone
                  )}
                >
                  <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", statusDotTone)} />
                  <span>{statusLabel}</span>
                </span>

                <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
                  {vehicle.is_commercial && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50/95 text-amber-800 border border-amber-200 shadow-[0_1px_4px_rgba(15,23,42,0.04)] shrink-0 whitespace-nowrap">
                      Yellow Board
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FCEEF1]/95 text-[#6B0F2B] border border-[#F7E5E9] shadow-[0_1px_4px_rgba(15,23,42,0.04)] whitespace-nowrap">
                    {classMeta.label}
                  </span>
                </div>
              </div>

              {vehicle.image_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={vehicle.image_url}
                  alt={displayTitle}
                  className="max-h-full max-w-full object-contain select-none"
                />
              ) : isAutoFetchingPhoto ? (
                <div className="flex flex-col items-center gap-1.5 text-[#881337]">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-[10px] font-bold">Fetching photo...</span>
                </div>
              ) : vehicle.vehicle_class === "two_wheeler" ? (
                <Bike className="w-16 h-16 sm:w-12 sm:h-12 text-[#881337]/75" />
              ) : vehicle.vehicle_class === "commercial_goods" ? (
                <Truck className="w-16 h-16 sm:w-12 sm:h-12 text-amber-700/80" />
              ) : (
                <Car className="w-16 h-16 sm:w-12 sm:h-12 text-[#881337]/75" />
              )}

              <button
                type="button"
                onClick={() => setIsPhotoPickerOpen(true)}
                title="Change vehicle photo"
                aria-label="Change vehicle photo"
                className="absolute bottom-3 right-3 sm:bottom-2 sm:right-2 w-8 h-8 sm:w-7 sm:h-7 rounded-full bg-white/95 hover:bg-white border border-[#F7E5E9] text-[#881337] flex items-center justify-center shadow-xs cursor-pointer transition-transform active:scale-95"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Vehicle Info */}
            <div className="min-w-0 px-4 pt-3.5 pb-4 sm:p-0 flex flex-col items-center text-center sm:block sm:text-left sm:space-y-2">
              {/* Desktop Status & Class Pills (Unchanged) */}
              <div className="hidden sm:flex items-center flex-wrap gap-1.5">
                <span className={cn("px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border", statusTone)}>
                  {statusLabel}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#FCEEF1] text-[#6B0F2B] border border-[#F7E5E9]">
                  {classMeta.label}
                </span>
                {vehicle.is_commercial && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                    Yellow Board
                  </span>
                )}
              </div>

              <h1 className="text-[20px] sm:text-2xl lg:text-[26px] font-black text-[#4A0D1D] tracking-tight leading-snug sm:leading-tight line-clamp-2 sm:truncate max-w-full">
                {displayTitle}
              </h1>

              {/* Mobile Plate + Structured Spec Row */}
              <div className="sm:hidden w-full flex flex-col items-center mt-2">
                <VehicleNumberPlate
                  plate={vehicle.formatted_plate}
                  isCommercial={vehicle.is_commercial}
                  size="md"
                />

                {mobileSpecs.length > 0 && (
                  <div className="w-full mt-3 pt-2.5 border-t border-[#FCEEF1] flex items-center justify-center flex-wrap gap-y-1.5">
                    {mobileSpecs.map((spec, idx) => (
                      <React.Fragment key={spec.key}>
                        {idx > 0 && (
                          <span
                            aria-hidden="true"
                            className="mx-3 h-3 w-px bg-[#ECCBD4]/80 shrink-0"
                          />
                        )}
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#7A3B4B] leading-none">
                          {spec.icon}
                          <span>{spec.label}</span>
                        </span>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>

              {/* Desktop Plate + Inline Meta (Unchanged) */}
              <div className="hidden sm:flex items-center flex-wrap gap-2.5 text-xs font-semibold text-[#8F5A66]">
                <VehicleNumberPlate
                  plate={vehicle.formatted_plate}
                  isCommercial={vehicle.is_commercial}
                  size="sm"
                />
                {vehicle.fuel_type && <span>{vehicle.fuel_type}</span>}
                {vehicle.manufacture_year && <span>• {vehicle.manufacture_year}</span>}
                {vehicle.rto_code && <span>• {vehicle.rto_code}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Validity Progress Rings Row (3 Cards for Private, 6 Cards for Commercial!) */}
        <div
          className={cn(
            "grid grid-cols-3 gap-2 sm:gap-3",
            vehicle.is_commercial
              ? "sm:grid-cols-3 lg:grid-cols-6"
              : "sm:grid-cols-3"
          )}
        >
          {mandatoryDocTypes.map((docType) => {
            const meta = VEHICLE_DOC_META[docType];
            const expiry = getExpiryDateForDocType(vehicle, docType);
            const docsForRing = currentDocs.filter((d) => d.doc_type === docType);
            const hasFile = docsForRing.length > 0;
            const stats = computeValidityStats(expiry, DOC_CYCLE_DAYS[docType] || 365);

            return (
              <button
                key={docType}
                type="button"
                onClick={() => {
                  if (docsForRing.length > 0) {
                    openCertificateViewer(docsForRing, meta.label);
                  } else {
                    triggerUpload(docType, "append");
                  }
                }}
                className={cn(
                  "min-w-0 w-full bg-white rounded-[16px] sm:rounded-[18px] border p-2.5 sm:p-3 shadow-[0_2px_16px_-4px_rgba(74,13,29,0.06)] transition-all cursor-pointer flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-2.5 active:scale-[0.98]",
                  stats.cardClass
                )}
              >
                <CircularProgressRing
                  percent={stats.pct}
                  size={44}
                  stroke={4}
                  strokeColor={stats.strokeColor}
                  trackColor={stats.trackColor}
                >
                  <span className={cn("text-[10px] font-black leading-none", stats.textClass)}>
                    {stats.centerText}
                  </span>
                </CircularProgressRing>

                <div className="min-w-0 w-full sm:w-auto sm:flex-1">
                  <p className="text-[11px] sm:text-[11.5px] font-black text-[#4A0D1D] truncate leading-tight">
                    {meta.shortLabel}
                  </p>
                  <p className={cn("text-[9.5px] sm:text-[10px] font-bold truncate mt-0.5", stats.textClass)}>
                    {stats.subLabel}
                  </p>
                  <p className="text-[9px] sm:text-[9.5px] font-semibold text-slate-400 truncate mt-0.5">
                    {hasFile ? "Uploaded" : "+ Upload"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Unified 2-Tab Card (Matches Hero Showroom & EmiDetailTabsCard pill tab aesthetic) */}
        <div className="mt-3.5 sm:mt-5 bg-white rounded-[24px] border border-[#F7E5E9] shadow-[0_6px_26px_-8px_rgba(74,13,29,0.09)] overflow-hidden">
          {/* Unified Pill Tab Bar */}
          <ScrollFadeRow
            fadeSize={36}
            edgeShadowColor="rgba(255, 255, 255, 0.96)"
            className="border-b border-[#FCEEF1]"
            scrollClassName="px-3.5 sm:px-6 pt-3.5 pb-3"
          >
            <div role="tablist" aria-label="Vehicle details tabs" className="inline-flex items-center gap-1.5">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "documents"}
                onClick={() => setActiveTab("documents")}
                className={cn(
                  "px-3 py-1.5 rounded-full text-[11px] sm:text-[12.5px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                  activeTab === "documents"
                    ? "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4] font-extrabold shadow-2xs"
                    : "bg-transparent border-transparent text-[#8F5A66] hover:text-[#4A0D1D] hover:bg-[#FDF6F7] font-semibold"
                )}
              >
                <span>Vehicle Papers</span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[9.5px] font-bold leading-none min-w-[17px] text-center",
                    activeTab === "documents"
                      ? "bg-[#881337] text-white"
                      : "bg-[#FCEEF1] text-[#8F5A66]"
                  )}
                >
                  {currentDocs.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "specs"}
                onClick={() => setActiveTab("specs")}
                className={cn(
                  "px-3 py-1.5 rounded-full text-[11px] sm:text-[12.5px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                  activeTab === "specs"
                    ? "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4] font-extrabold shadow-2xs"
                    : "bg-transparent border-transparent text-[#8F5A66] hover:text-[#4A0D1D] hover:bg-[#FDF6F7] font-semibold"
                )}
              >
                <span>Specs &amp; Alerts</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "history"}
                onClick={() => setActiveTab("history")}
                className={cn(
                  "px-3 py-1.5 rounded-full text-[11px] sm:text-[12.5px] whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 border touch-manipulation active:scale-[0.98]",
                  activeTab === "history"
                    ? "bg-[#FCEEF1] text-[#4A0D1D] border-[#ECCBD4] font-extrabold shadow-2xs"
                    : "bg-transparent border-transparent text-[#8F5A66] hover:text-[#4A0D1D] hover:bg-[#FDF6F7] font-semibold"
                )}
              >
                <span>Share History</span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[9.5px] font-bold leading-none min-w-[17px] text-center tabular-nums",
                    activeTab === "history"
                      ? "bg-[#881337] text-white"
                      : "bg-[#FCEEF1] text-[#8F5A66]"
                  )}
                >
                  {(vehicle.share_logs || []).length}
                </span>
              </button>
            </div>
          </ScrollFadeRow>

          {/* Tab 1: Vehicle Papers Checklist */}
          {activeTab === "documents" && (
            <div className="p-3.5 sm:p-6 space-y-4">
              {isUploadingDoc && (
                <div className="px-4 py-2.5 rounded-2xl bg-[#FCEEF1] border border-[#F7E5E9] flex items-center gap-2 text-[11px] font-bold text-[#6B0F2B]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#881337]" />
                  <span>Scanning &amp; encrypting document...</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {mandatoryDocTypes.map((docType) => {
                  const meta = VEHICLE_DOC_META[docType];
                  const docsForType = currentDocs.filter((d) => d.doc_type === docType);
                  const uploaded = docsForType[0];
                  const fileCount = docsForType.length;
                  const expiry =
                    docsForType.find((d) => Boolean(d.expiry_date))?.expiry_date ||
                    getExpiryDateForDocType(vehicle, docType);
                  const stats = computeValidityStats(expiry, DOC_CYCLE_DAYS[docType] || 365);
                  const isExpired = stats.status === "expired";
                  const isSoon = stats.status === "soon";

                  const docThumbBorderClass = "border-[#F0D5DC]";

                  const docIconTileClass = !uploaded
                    ? "bg-white border-[#F0D5DC] text-[#881337]/75"
                    : isExpired
                    ? "bg-rose-100/80 border-rose-200 text-rose-600"
                    : isSoon
                    ? "bg-amber-50 border-amber-200/85 text-amber-700"
                    : "bg-emerald-50 border-emerald-200/85 text-emerald-700";

                  const docBadgeClass = !uploaded
                    ? "bg-amber-50/90 text-amber-800 border-amber-200/85"
                    : isExpired
                    ? "bg-rose-100/90 text-rose-700 border-rose-200"
                    : isSoon
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200";

                  const docBadgeDotClass = !uploaded
                    ? "bg-amber-500"
                    : isExpired
                    ? "bg-rose-500"
                    : isSoon
                    ? "bg-amber-500"
                    : "bg-emerald-500";

                  const docBadgeText = !uploaded
                    ? "Missing"
                    : isExpired
                    ? "Expired"
                    : isSoon
                    ? "Soon"
                    : "Valid";

                  const showDockedRenewal = Boolean(uploaded && (isExpired || isSoon));

                  return (
                    <div
                      key={docType}
                      className={cn(
                        "rounded-[20px] border overflow-hidden flex flex-col justify-between transition-all",
                        uploaded
                          ? isExpired
                            ? "bg-rose-50/45 border-rose-200 shadow-[0_2px_14px_-4px_rgba(225,29,72,0.12)]"
                            : "bg-white border-[#F7E5E9] shadow-[0_2px_16px_-6px_rgba(74,13,29,0.08)]"
                          : "bg-[#FDF6F7]/75 border-dashed border-[#E8C5CF]"
                      )}
                    >
                      <div className="p-3.5 sm:p-4 flex flex-col justify-between gap-3 flex-1">
                        {/* Header Row: Real Doc Thumbnail (if uploaded) or Icon Tile + Title/Date + Status Pill */}
                        <div className="flex items-start gap-2.5">
                          {uploaded ? (
                            <div className="relative shrink-0">
                              <VehicleDocumentThumbnail
                                vehicleId={vehicle.id}
                                doc={uploaded}
                                borderClass={docThumbBorderClass}
                                fallbackTileClass={docIconTileClass}
                                className="w-11 h-11 rounded-[14px]"
                                onClick={() => openCertificateViewer(docsForType, meta.label)}
                              />
                              {fileCount > 1 && (
                                <span
                                  title={`${fileCount} files attached`}
                                  className="pointer-events-none absolute -bottom-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#881337] text-white text-[9px] font-black flex items-center justify-center border-[1.5px] border-white shadow-xs tabular-nums"
                                >
                                  {fileCount}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div
                              className={cn(
                                "w-11 h-11 rounded-[14px] border flex items-center justify-center shrink-0",
                                docIconTileClass
                              )}
                            >
                              {docType === "insurance" ? (
                                <ShieldCheck className="w-4.5 h-4.5" strokeWidth={2} />
                              ) : (
                                <FileText className="w-4.5 h-4.5" strokeWidth={2} />
                              )}
                            </div>
                          )}

                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[12px] sm:text-[12.5px] font-black text-[#4A0D1D] truncate leading-snug">
                                {meta.label}
                              </p>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold border shrink-0",
                                  docBadgeClass
                                )}
                              >
                                <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", docBadgeDotClass)} />
                                <span>{docBadgeText}</span>
                              </span>
                            </div>
                            <p
                              className={cn(
                                "text-[10.5px] mt-0.5 truncate",
                                expiry
                                  ? cn("font-bold", stats.textClass)
                                  : "font-semibold text-[#8F5A66]/80"
                              )}
                            >
                              {expiry
                                ? isExpired
                                  ? `Expired on ${formatVehicleDate(expiry)}`
                                  : `Valid till ${formatVehicleDate(expiry)}`
                                : uploaded
                                ? "Uploaded • Expiry date not set"
                                : "Expiry date not set"}
                              {fileCount > 1 ? ` • ${fileCount} files` : ""}
                            </p>
                          </div>
                        </div>

                        {/* Hairline-Separated Uniform Action Row (View Papers + Download Popup + Manage/Upload — Documents Vault Parity) */}
                        <div
                          className={cn(
                            "flex items-center gap-1.5 pt-2.5 border-t",
                            uploaded
                              ? isExpired
                                ? "border-rose-200/70"
                                : "border-[#FCEEF1]"
                              : "border-[#F3DDE3]/80"
                          )}
                        >
                          {uploaded ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openCertificateViewer(docsForType, meta.label)}
                                className="flex-1 h-8.5 rounded-full bg-[#FCEEF1] hover:bg-[#F5D5DC] text-[#6B0F2B] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-[0.98]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>
                                  {fileCount > 1 ? `View Papers (${fileCount})` : "View Paper"}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setShareAction({ action: "download", docType })}
                                title={`Download ${meta.shortLabel}`}
                                aria-label={`Download ${meta.shortLabel}`}
                                className="w-8.5 h-8.5 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center cursor-pointer transition-colors active:scale-95 shrink-0"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setManageDocType(docType)}
                                title="Add more files / Replace"
                                aria-label="Manage or add files"
                                className="w-8.5 h-8.5 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#6B0F2B] flex items-center justify-center cursor-pointer transition-colors active:scale-95 shrink-0"
                              >
                                <Upload className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={isUploadingDoc}
                              onClick={() => triggerUpload(docType, "append")}
                              className="w-full h-8.5 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#E5BCC8] text-[#881337] shadow-[0_2px_10px_-4px_rgba(74,13,29,0.12)] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-50"
                            >
                              <Upload className="w-3 h-3" />
                              <span>Upload {meta.shortLabel}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Contextual Docked Renewal Footer (Matches Documents Vault 1:1 when expired / expiring soon) */}
                      {showDockedRenewal && (
                        <div
                          className={cn(
                            "px-3.5 sm:px-4 py-2.5 border-t flex items-center justify-between gap-2",
                            isExpired
                              ? "border-rose-200/80 bg-gradient-to-r from-rose-50/90 via-rose-50/55 to-[#FFF8F6]"
                              : "border-amber-200/80 bg-gradient-to-r from-[#FFF7EB] to-[#FFFBF5]"
                          )}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={cn(
                                "w-1.5 h-1.5 rounded-full shrink-0",
                                isExpired ? "bg-rose-500" : "bg-amber-500"
                              )}
                            />
                            <p
                              className={cn(
                                "text-[11px] font-extrabold leading-tight truncate",
                                isExpired ? "text-rose-800" : "text-amber-900"
                              )}
                            >
                              {isExpired
                                ? expiry
                                  ? `Expired · ${formatVehicleDate(expiry)}`
                                  : "Paper Expired"
                                : expiry
                                ? `Expiring · ${formatVehicleDate(expiry)}`
                                : "Expiring Soon"}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={isUploadingDoc}
                            onClick={() => triggerUpload(docType, "replace")}
                            className={cn(
                              "h-8 px-3 rounded-full text-white text-[10.5px] font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-all active:scale-[0.98] touch-manipulation disabled:opacity-50",
                              isExpired
                                ? "bg-rose-600 hover:bg-rose-700 shadow-[0_3px_10px_-3px_rgba(225,29,72,0.45)]"
                                : "btn-gradient-maroon shadow-[0_3px_10px_-3px_rgba(136,19,55,0.35)]"
                            )}
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Renew &amp; Upload</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Extra / Additional Documents */}
              <div className="pt-3.5 border-t border-[#FCEEF1] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-[10px] font-black uppercase tracking-wider text-[#8F5A66] truncate">
                      Additional Documents
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-[#FCEEF1] text-[#881337] shrink-0">
                      {extraDocs.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isUploadingDoc}
                    onClick={() => triggerUpload("other", "append")}
                    className="h-7.5 inline-flex items-center gap-1 px-3 rounded-full bg-[#FCEEF1] hover:bg-[#F5D5DC] border border-[#ECCBD4] text-[#881337] text-[10.5px] font-extrabold cursor-pointer transition-colors active:scale-95 shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Paper</span>
                  </button>
                </div>

                {extraDocs.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {extraDocs.map((doc) => {
                      const extraTitle =
                        doc.title || VEHICLE_DOC_META[doc.doc_type]?.label || "Document";
                      return (
                      <div
                        key={doc.id}
                        className="px-3.5 py-3 rounded-[18px] bg-[#FDF6F7] border border-[#F7E5E9] flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <VehicleDocumentThumbnail
                            vehicleId={vehicle.id}
                            doc={doc}
                            borderClass="border-[#F7E5E9]"
                            fallbackTileClass="bg-white text-[#881337]"
                            className="w-10 h-10 rounded-xl"
                            onClick={() => openCertificateViewer([doc], extraTitle, doc.id)}
                          />
                          <div className="min-w-0">
                            <p className="text-[11.5px] font-extrabold text-[#4A0D1D] truncate">
                              {extraTitle}
                            </p>
                            <p className="text-[10px] font-semibold text-[#8F5A66] truncate">
                              {doc.original_filename || "Encrypted file"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openCertificateViewer([doc], extraTitle, doc.id)}
                            title="View"
                            aria-label="View"
                            className="w-8 h-8 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#6B0F2B] flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setShareAction({
                                action: "download",
                                docId: doc.id,
                                title: extraTitle,
                              })
                            }
                            title="Download"
                            aria-label="Download"
                            className="w-8 h-8 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteDocsTarget({ docs: [doc], label: extraTitle })
                            }
                            title="Delete file"
                            aria-label="Delete file"
                            className="w-8 h-8 rounded-full bg-white hover:bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Specs, Extra Fields, Milestones & Alerts */}
          {activeTab === "specs" && (
            <div className="p-4 sm:p-6 space-y-5">
              {/* Sensitive Reveal Bar */}
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[10.5px] font-black uppercase tracking-wider text-[#8F5A66]">
                  RC Specifications &amp; Ownership
                </h3>
                <button
                  type="button"
                  onClick={() => setRevealSensitive((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FCEEF1] hover:bg-[#F5D5DC] text-[#881337] text-[10.5px] font-extrabold cursor-pointer"
                >
                  {revealSensitive ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{revealSensitive ? "Mask Numbers" : "Reveal Numbers"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { key: "owner", label: "Registered Owner", value: vehicle.owner_name, sensitive: false },
                  { key: "maker", label: "Manufacturer", value: vehicle.maker, sensitive: false },
                  { key: "model", label: "Model / Variant", value: [vehicle.model, vehicle.variant].filter(Boolean).join(" "), sensitive: false },
                  { key: "chassis", label: "Chassis Number", value: vehicle.chassis_number, sensitive: true },
                  { key: "engine", label: "Engine Number", value: vehicle.engine_number, sensitive: true },
                  { key: "rto", label: "RTO Office", value: [vehicle.rto_code, vehicle.rto_office].filter(Boolean).join(" — "), sensitive: false },
                  { key: "fuel", label: "Fuel Type", value: vehicle.fuel_type, sensitive: false },
                  { key: "color", label: "Color", value: vehicle.color, sensitive: false },
                  { key: "reg_date", label: "Registration Date", value: vehicle.registration_date ? formatVehicleDate(vehicle.registration_date) : null, sensitive: false },
                  { key: "ins_provider", label: "Insurance Provider", value: vehicle.insurance_provider, sensitive: false },
                  { key: "ins_policy", label: "Policy Number", value: vehicle.insurance_policy_number, sensitive: true },
                  { key: "permit_type", label: "Permit Type", value: vehicle.permit_type, sensitive: false },
                ]
                  .filter((f) => Boolean(f.value))
                  .map((field) => {
                    const shown =
                      field.sensitive && !revealSensitive
                        ? maskValue(String(field.value))
                        : String(field.value);
                    return (
                      <div
                        key={field.key}
                        className="rounded-2xl bg-[#FDF6F7] border border-[#F7E5E9] px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#8F5A66]">
                            {field.label}
                          </p>
                          <p className="text-[11.5px] sm:text-[12.5px] font-extrabold text-[#4A0D1D] truncate mt-0.5">
                            {shown}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyText(field.key, String(field.value))}
                          className="w-7.5 h-7.5 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center shrink-0 cursor-pointer"
                          title="Copy value"
                        >
                          {copiedKey === field.key ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
              </div>

              {/* Extra Custom Fields */}
              {Array.isArray(vehicle.extra_fields) && vehicle.extra_fields.length > 0 && (
                <div className="pt-3 border-t border-[#FCEEF1] space-y-2.5">
                  <h3 className="text-[10.5px] font-black uppercase tracking-wider text-[#8F5A66]">
                    Additional Fields
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {vehicle.extra_fields.map((ef, idx) => (
                      <div
                        key={`${ef.label}-${idx}`}
                        className="rounded-2xl bg-white border border-[#F7E5E9] px-3.5 py-2.5"
                      >
                        <p className="text-[9.5px] font-bold uppercase text-[#8F5A66]">{ef.label}</p>
                        <p className="text-[11.5px] font-extrabold text-[#4A0D1D] mt-0.5">{ef.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extra Milestone Dates */}
              {Array.isArray(vehicle.milestone_dates) && vehicle.milestone_dates.length > 0 && (
                <div className="pt-3 border-t border-[#FCEEF1] space-y-2.5">
                  <h3 className="text-[10.5px] font-black uppercase tracking-wider text-[#8F5A66]">
                    Extra Milestone Dates
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {vehicle.milestone_dates.map((m, idx) => (
                      <div
                        key={`${m.label}-${idx}`}
                        className="rounded-2xl bg-[#FDF6F7] border border-[#F7E5E9] px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Calendar className="w-3.5 h-3.5 text-[#881337] shrink-0" />
                          <span className="text-[11.5px] font-extrabold text-[#4A0D1D] truncate">
                            {m.label}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-[#881337] shrink-0">
                          {formatVehicleDate(m.date)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Automated Reminder Settings Summary (EMI Detail Reference Style) */}
              {(() => {
                const normalizedVehicleTime = normalizeReminderTime(vehicle.reminder_time);
                const isCustomTime = Boolean(
                  normalizedVehicleTime && normalizedVehicleTime !== DEFAULT_REMINDER_TIME
                );
                const effectiveReminderTime = normalizedVehicleTime || DEFAULT_REMINDER_TIME;
                const isRemindersOn = vehicle.reminder_enabled !== false;
                const daysSummary = formatReminderDaysSummary(
                  vehicle.reminder_days_before || [30, 15, 7, 1, 0]
                );

                return (
                  <div className="pt-3 border-t border-[#FCEEF1]">
                    <div className="space-y-1">
                      <p className="text-[10.5px] font-semibold text-[#8F5A66]">
                        Automated Renewal Alerts
                      </p>
                      {isRemindersOn ? (
                        <>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Clock className="w-3.5 h-3.5 text-[#881337] shrink-0" />
                            <span className="text-[13px] font-black text-[#4A0D1D] tabular-nums">
                              {formatReminderTimeDisplay(effectiveReminderTime)}
                            </span>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[9.5px] font-bold border",
                                isCustomTime
                                  ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]"
                                  : "bg-slate-50 text-slate-500 border-slate-200"
                              )}
                            >
                              {isCustomTime ? "Custom" : "Default"}
                            </span>
                          </div>
                          <p className="text-[10.5px] font-medium text-slate-500">
                            {isCustomTime ? "Custom time for this vehicle" : "From Reminder Settings"} • {daysSummary}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-[13px] font-bold text-slate-400">Disabled</p>
                          <p className="text-[10.5px] font-medium text-slate-400">
                            Enable alerts in Edit Vehicle to receive reminders
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Tab 3: Dedicated Share & Download History (1:1 Parity with Documents Vault) */}
          {activeTab === "history" && (
            <div className="p-4 sm:p-6 space-y-3.5 animate-fade-in">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[10.5px] font-black uppercase tracking-wider text-[#8F5A66]">
                  Share &amp; Download Activity ({(vehicle.share_logs || []).length})
                </h3>
                <button
                  type="button"
                  disabled={!hasAnyUploadedDoc}
                  onClick={() => setShareAction({ action: "share" })}
                  className="h-7.5 px-3 rounded-full bg-[#FCEEF1] hover:bg-[#F5D5DC] border border-[#ECCBD4] text-[#881337] text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-95 disabled:opacity-45"
                >
                  <Share2 className="w-3 h-3" />
                  <span>Share</span>
                </button>
              </div>

              {(vehicle.share_logs || []).length === 0 ? (
                <div className="rounded-[20px] border border-dashed border-[#E8C5CF] bg-[#FDF6F7]/80 px-5 py-8 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-white border border-[#F7E5E9] text-[#881337] flex items-center justify-center mx-auto">
                    <Share2 className="w-4.5 h-4.5" />
                  </div>
                  <p className="text-xs font-extrabold text-[#4A0D1D]">No share activity yet</p>
                  <p className="text-[11px] font-medium text-[#8F5A66]">
                    Downloads, native shares, and secure RTO/police links will appear here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(vehicle.share_logs || []).map((log) => {
                    const isLink = log.share_channel === "secure_link";
                    const isDownload = log.share_channel === "download";
                    const isNativeShare = log.share_channel === "native_share";
                    const isRevoked = Boolean(log.revoked_at);
                    const isExpiredLog =
                      log.expires_at ? new Date(log.expires_at).getTime() < nowMs : false;
                    const canRevoke = isLink && !isRevoked && !isExpiredLog;

                    const allVehicleDocs = vehicle.documents || [];
                    const typeTotals: Record<string, number> = {};
                    for (const item of currentDocs) {
                      typeTotals[item.doc_type] = (typeTotals[item.doc_type] || 0) + 1;
                    }
                    const resolvedPapers = (log.document_ids || [])
                      .map((did) => {
                        const found = allVehicleDocs.find((d) => d.id === did);
                        if (!found) return null;
                        const meta = VEHICLE_DOC_META[found.doc_type];
                        const shortLabel = meta?.shortLabel || found.doc_type.toUpperCase();
                        const sameTypeCurrent = currentDocs.filter((d) => d.doc_type === found.doc_type);
                        const idxInType = sameTypeCurrent.findIndex((d) => d.id === found.id);
                        const label =
                          found.is_current === false
                            ? `${shortLabel} (Old)`
                            : (typeTotals[found.doc_type] || 0) > 1 && idxInType >= 0
                            ? `${shortLabel} #${idxInType + 1}`
                            : shortLabel;
                        return { id: found.id, label, archived: found.is_current === false };
                      })
                      .filter(Boolean) as Array<{ id: number; label: string; archived: boolean }>;

                    const timeLabel = (() => {
                      const d = new Date(log.created_at);
                      if (Number.isNaN(d.getTime())) return formatVehicleDate(log.created_at);
                      const datePart = formatVehicleDate(log.created_at);
                      const timePart = d.toLocaleTimeString("en-IN", {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      });
                      return `${datePart} • ${timePart}`;
                    })();

                    return (
                      <div
                        key={log.id}
                        className="rounded-2xl border border-[#F7E5E9] bg-[#FDF6F7] px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-full bg-white text-[#881337] border border-[#F7E5E9] flex items-center justify-center shrink-0 mt-0.5">
                            {isLink ? (
                              <Link2 className="w-3.5 h-3.5" />
                            ) : isDownload ? (
                              <Download className="w-3.5 h-3.5" />
                            ) : isNativeShare ? (
                              <Share2 className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center flex-wrap gap-1.5">
                              <p className="text-[11.5px] font-extrabold text-[#4A0D1D] capitalize truncate leading-tight">
                                {log.share_channel.replace(/_/g, " ")}
                              </p>
                              {resolvedPapers.map((pg) => (
                                <span
                                  key={pg.id}
                                  className={cn(
                                    "px-1.5 py-0.5 rounded-full text-[9px] font-extrabold border leading-none shrink-0",
                                    pg.archived
                                      ? "bg-white text-[#8F5A66] border-[#F0D5DC]"
                                      : "bg-[#FCEEF1] text-[#6B0F2B] border-[#ECCBD4]"
                                  )}
                                >
                                  {pg.label}
                                </span>
                              ))}
                              {resolvedPapers.length > 1 && (
                                <span className="px-1.5 py-0.5 rounded-full text-[8.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 leading-none shrink-0">
                                  Combined PDF
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] font-semibold text-[#8F5A66] leading-tight">
                              {timeLabel}
                              {isRevoked
                                ? " • Revoked"
                                : isExpiredLog
                                ? " • Expired"
                                : log.view_count > 0
                                ? ` • ${log.view_count} views`
                                : ""}
                            </p>
                          </div>
                        </div>

                        {canRevoke && (
                          <button
                            type="button"
                            onClick={() => handleRevokeShareLink(log.id)}
                            className="h-7 px-2.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors active:scale-95"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Revoke</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Download / Share Papers Modal (Single Focused Button — Scoped to docType or docId when opened from a paper card) */}
      <VehicleShareDownloadModal
        vehicle={shareAction ? vehicle : null}
        action={shareAction?.action ?? "download"}
        filterDocType={shareAction?.docType ?? null}
        filterDocId={shareAction?.docId ?? null}
        customTitle={shareAction?.title ?? null}
        onClose={() => setShareAction(null)}
        onCompleted={() => loadVehicle(true, true)}
      />

      {/* Vehicle Photo Picker Modal */}
      {isPhotoPickerOpen && (
        <VehiclePhotoPickerModal
          isOpen={isPhotoPickerOpen}
          maker={vehicle.maker || ""}
          model={vehicle.model || ""}
          color={vehicle.color}
          year={vehicle.manufacture_year}
          vehicleId={vehicle.id}
          onClose={() => setIsPhotoPickerOpen(false)}
          onSaved={(imgUrl, slug, tint) => {
            setVehicle((prev) =>
              prev
                ? {
                    ...prev,
                    image_url: imgUrl,
                    catalog_image_slug: slug ?? prev.catalog_image_slug,
                    dominant_tint: tint ?? prev.dominant_tint,
                  }
                : prev
            );
            setIsPhotoPickerOpen(false);
          }}
        />
      )}

      {/* Document Type Mismatch Confirmation Modal */}
      {docTypeMismatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A0D1D]/45 backdrop-blur-xs"
          onClick={() => setDocTypeMismatch(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-[24px] border border-[#F7E5E9] shadow-2xl p-5 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="text-base font-black text-[#4A0D1D]">
                Different Document Detected
              </h3>
              <p className="text-xs text-[#8F5A66]">
                You opened{" "}
                <strong>{VEHICLE_DOC_META[docTypeMismatch.selectedType].shortLabel}</strong>, but AI
                detected this file as{" "}
                <strong className="text-[#881337]">
                  {VEHICLE_DOC_META[docTypeMismatch.detectedType].label}
                </strong>
                . Where should we save it?
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  const m = docTypeMismatch;
                  setDocTypeMismatch(null);
                  const synced = buildReuploadSyncPayload(vehicle, m.detectedType, m.extracted);
                  performDocUpload(m.files, m.detectedType, m.mode, synced);
                }}
                className="w-full h-10 rounded-xl btn-gradient-maroon text-white text-xs font-extrabold cursor-pointer"
              >
                Save as {VEHICLE_DOC_META[docTypeMismatch.detectedType].shortLabel} (Recommended)
              </button>
              <button
                type="button"
                onClick={() => {
                  const m = docTypeMismatch;
                  setDocTypeMismatch(null);
                  const synced = buildReuploadSyncPayload(vehicle, m.selectedType, m.extracted);
                  performDocUpload(m.files, m.selectedType, m.mode, synced);
                }}
                className="w-full h-9 rounded-xl bg-[#FCEEF1] text-[#6B0F2B] text-xs font-bold cursor-pointer"
              >
                Save in {VEHICLE_DOC_META[docTypeMismatch.selectedType].shortLabel} anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage / Add Multiple Files Bottom-Sheet for a Certificate */}
      {manageDocType && manageMeta && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#4A0D1D]/45 backdrop-blur-xs"
          onClick={() => setManageDocType(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-[26px] sm:rounded-[24px] border border-[#F7E5E9] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
          >
            {/* Mobile drag handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[#FDF6F7]">
              <span className="w-10 h-1 rounded-full bg-[#4A0D1D]/15" />
            </div>

            <div className="px-4 py-3 sm:py-3.5 bg-[#FDF6F7] border-b border-[#F7E5E9] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-black text-[#4A0D1D] truncate">
                  {manageMeta.label}
                </h3>
                <p className="text-[10.5px] font-semibold text-[#8F5A66] mt-0.5">
                  {managedDocs.length} attached file{managedDocs.length === 1 ? "" : "s"} • Add multiple photos or PDFs
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManageDocType(null)}
                aria-label="Close"
                className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-[#4A0D1D] border border-white shadow-2xs flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2 max-h-[50vh] overflow-y-auto">
              {managedDocs.length === 0 ? (
                <p className="text-xs font-semibold text-[#8F5A66] text-center py-6">
                  No files attached yet. Add photos or PDFs below.
                </p>
              ) : (
                managedDocs.map((doc, idx) => (
                  <div
                    key={doc.id}
                    className="px-3 py-2.5 rounded-2xl bg-[#FDF6F7] border border-[#F7E5E9] flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <VehicleDocumentThumbnail
                        vehicleId={vehicle.id}
                        doc={doc}
                        borderClass="border-[#F0D5DC]"
                        fallbackTileClass="bg-white text-[#881337]"
                        className="w-10 h-10 rounded-xl"
                        onClick={() => {
                          openCertificateViewer(managedDocs, manageMeta.label, doc.id);
                        }}
                      />
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-extrabold text-[#4A0D1D] truncate">
                          {managedDocs.length > 1
                            ? `${manageMeta.shortLabel} — File ${idx + 1}`
                            : manageMeta.shortLabel}
                        </p>
                        <p className="text-[10px] font-semibold text-[#8F5A66] truncate">
                          {doc.original_filename || (doc.mime_type?.includes("pdf") ? "PDF file" : "Image file")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          openCertificateViewer(managedDocs, manageMeta.label, doc.id);
                        }}
                        title="View"
                        className="w-8 h-8 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#6B0F2B] flex items-center justify-center cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteDocsTarget({
                            docs: [doc],
                            label: `${manageMeta.shortLabel} (File ${idx + 1})`,
                          })
                        }
                        title="Remove this file"
                        className="w-8 h-8 rounded-full bg-white hover:bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 pt-3 bg-[#FDF6F7] border-t border-[#F7E5E9] space-y-2">
              <button
                type="button"
                disabled={isUploadingDoc}
                onClick={() => {
                  const dt = manageDocType;
                  setManageDocType(null);
                  triggerUpload(dt, "append");
                }}
                className="w-full h-10 rounded-full btn-gradient-maroon text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-[0.99] disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add More Files (Photos / PDFs)</span>
              </button>
              {managedDocs.length > 0 && (
                <button
                  type="button"
                  disabled={isUploadingDoc}
                  onClick={() => {
                    const dt = manageDocType;
                    setManageDocType(null);
                    triggerUpload(dt, "replace");
                  }}
                  className="w-full h-9 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#E5BCC8] text-[#6B0F2B] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                >
                  <Upload className="w-3 h-3" />
                  <span>Replace All with Renewed Copy</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Document Confirmation Modal (Unified MyVello Standard) */}
      <DeleteConfirmationModal
        isOpen={Boolean(deleteDocsTarget)}
        onClose={() => setDeleteDocsTarget(null)}
        onConfirm={handleConfirmDeleteDocs}
        theme="maroon"
        title={
          deleteDocsTarget && deleteDocsTarget.docs.length > 1
            ? `Delete All ${deleteDocsTarget.docs.length} Files?`
            : "Delete Document?"
        }
        description={
          deleteDocsTarget ? (
            <>
              Deleting{" "}
              <strong className="text-[#4A0D1D] font-bold">
                {deleteDocsTarget.label}
              </strong>{" "}
              permanently removes{" "}
              {deleteDocsTarget.docs.length > 1
                ? `all ${deleteDocsTarget.docs.length} encrypted files`
                : "this encrypted file"}{" "}
              from your garage vault and cannot be undone.
            </>
          ) : null
        }
        confirmLabel={
          deleteDocsTarget && deleteDocsTarget.docs.length > 1
            ? `Yes, Delete All ${deleteDocsTarget.docs.length} Files`
            : "Yes, Delete Document"
        }
        isDeleting={isDeletingDoc}
      />

      {/* Delete Vehicle Confirmation Modal (Unified MyVello Standard) */}
      <DeleteConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        theme="maroon"
        title="Delete Vehicle?"
        description={
          <>
            Deleting <strong className="text-[#4A0D1D] font-bold">{displayTitle}</strong> (
            {vehicle.formatted_plate}) permanently removes this vehicle along with all
            encrypted documents.
          </>
        }
        confirmLabel="Yes, Delete Vehicle"
        isDeleting={isDeleting}
      />
      {/* Unified Upload / Add Paper Sheet (Camera | Images/PDF | Add from a link) */}
      {uploadSheetConfig && (
        <VehiclePaperUploadSheet
          isOpen
          docType={uploadSheetConfig.docType}
          mode={uploadSheetConfig.mode}
          isBusy={isUploadingDoc}
          onClose={() => setUploadSheetConfig(null)}
          onFilesReady={(files, customTitle) =>
            handleFilesSubmitted(
              files,
              uploadSheetConfig.docType,
              uploadSheetConfig.mode,
              customTitle
            )
          }
        />
      )}

      {/* Full-Screen Inspection Mode (MVD) OR Dedicated Single-Paper Viewer */}
      {viewerScope && (
        <VehicleInspectionViewer
          vehicle={vehicle}
          documents={viewerScope.docs}
          initialDocId={viewerScope.initialDocId}
          mode={viewerScope.mode}
          headerTitle={viewerScope.headerTitle}
          onClose={() => setViewerScope(null)}
        />
      )}
    </DashboardLayout>
  );
}
