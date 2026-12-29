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
  CheckCircle2,
  Plus,
  Loader2,
  Users,
  Copy,
  Check,
  Camera,
  Calendar,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BrandLogo } from "@/components/common/BrandLogo";
import { VehicleNumberPlate } from "@/components/vehicles/VehicleNumberPlate";
import { VehiclePhotoPickerModal } from "@/components/vehicles/VehiclePhotoPickerModal";
import {
  VehicleShareDownloadModal,
  type VehicleShareModalAction,
} from "@/components/vehicles/VehicleShareDownloadModal";
import { VehicleInspectionViewer } from "@/components/vehicles/VehicleInspectionViewer";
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

type DetailTab = "documents" | "specs";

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

export default function VehicleDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const { goBack } = useAppNavigation();
  const vehicleId = Number(params.id);

  const initialTabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<DetailTab>(
    initialTabParam === "specs" ? "specs" : "documents"
  );

  const [vehicle, setVehicle] = useState<Vehicle | null>(() =>
    !Number.isNaN(vehicleId) ? getQuickCache<Vehicle>(`veh_detail:${vehicleId}`) ?? null : null
  );
  const [isLoading, setIsLoading] = useState(() =>
    !Number.isNaN(vehicleId) ? !getQuickCache<Vehicle>(`veh_detail:${vehicleId}`) : true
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
  const [shareAction, setShareAction] = useState<VehicleShareModalAction | null>(null);
  const [isCopyingLink, setIsCopyingLink] = useState(false);
  const [isLinkCopied, setIsLinkCopied] = useState(false);

  // Sensitive data reveal & copy
  const [revealSensitive, setRevealSensitive] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Upload state
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [uploadDocType, setUploadDocType] = useState<VehicleDocType>("rc");
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docTypeMismatch, setDocTypeMismatch] = useState<{
    file: File;
    selectedType: VehicleDocType;
    detectedType: VehicleDocType;
    extractedExpiry?: string;
    referenceNumber?: string;
    issuerName?: string;
    vehicleUpdates?: Record<string, string | number>;
  } | null>(null);

  // Preview Modal & Inspection Mode
  const [previewDoc, setPreviewDoc] = useState<VehicleDocumentItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isInspectionOpen, setIsInspectionOpen] = useState(false);

  const loadVehicle = useCallback(async (isSilent = false) => {
    if (!vehicleId || Number.isNaN(vehicleId)) {
      setErrorMsg("Invalid vehicle ID.");
      setIsLoading(false);
      return;
    }
    const cacheKey = `veh_detail:${vehicleId}`;
    const cached = getQuickCache<Vehicle>(cacheKey);
    if (cached && !isSilent) {
      setVehicle(cached);
      setIsLoading(false);
    }
    try {
      const data = await dedupeRequest(cacheKey, () => vehicleService.getVehicle(vehicleId));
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
      if (previewDoc) {
        setPreviewDoc(null);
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
  }, [previewDoc, shareAction, isDeleteOpen, isDeleting, isPhotoPickerOpen, isMoreOpen, handleClosePopup]);

  // Close More popover on outside click
  useEffect(() => {
    if (!isMoreOpen) return;
    const onClick = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [isMoreOpen]);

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

  const previewDocId = previewDoc?.id ?? null;

  // Load decrypted preview blob ONLY when previewDoc ID or vehicle ID changes
  useEffect(() => {
    if (!previewDocId || !vehicleIdLoaded) {
      setPreviewUrl(null);
      return;
    }
    let cancelled = false;
    let url: string | null = null;
    setIsLoadingPreview(true);
    vehicleService
      .fetchDocumentBlob(vehicleIdLoaded, previewDocId, false)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) showToast("Could not decrypt document preview");
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPreview(false);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [previewDocId, vehicleIdLoaded, showToast]);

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
      setTimeout(() => setIsLinkCopied(false), 2500);
    } catch {
      showToast("Failed to copy share link");
    } finally {
      setIsCopyingLink(false);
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

  const triggerUpload = (docType: VehicleDocType) => {
    setUploadDocType(docType);
    uploadInputRef.current?.click();
  };

  const performDocUpload = async (
    file: File,
    targetDocType: VehicleDocType,
    extraMeta?: {
      expiry?: string;
      referenceNumber?: string;
      issuerName?: string;
      vehicleUpdates?: Record<string, string | number>;
    }
  ) => {
    if (!vehicle) return;
    setIsUploadingDoc(true);
    try {
      const expiry = extraMeta?.expiry || getExpiryDateForDocType(vehicle, targetDocType) || undefined;
      await vehicleService.uploadDocument(vehicle.id, {
        doc_type: targetDocType,
        file,
        title: `${VEHICLE_DOC_META[targetDocType].shortLabel} — ${vehicle.formatted_plate}`,
        expiry_date: expiry,
        reference_number: extraMeta?.referenceNumber,
        issuer_name: extraMeta?.issuerName,
      });

      const updates = extraMeta?.vehicleUpdates;
      const updatedCount = updates ? Object.keys(updates).length : 0;
      if (updates && updatedCount > 0) {
        await vehicleService.updateVehicle(vehicle.id, updates);
        showToast(`${VEHICLE_DOC_META[targetDocType].shortLabel} saved & vehicle details updated!`);
      } else {
        showToast(`${VEHICLE_DOC_META[targetDocType].shortLabel} encrypted & saved!`);
      }
      loadVehicle();
    } catch {
      showToast("Failed to upload document");
    } finally {
      setIsUploadingDoc(false);
      if (uploadInputRef.current) uploadInputRef.current.value = "";
    }
  };

  const handleFileSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !vehicle) return;
    const file = fileList[0];
    setIsUploadingDoc(true);

    try {
      const classMeta = VEHICLE_CLASS_META[vehicle.vehicle_class];
      if (classMeta.mandatoryDocs.includes(uploadDocType)) {
        try {
          const analysis = await vehicleService.analyzeVehicleDocuments([file]);
          const ext = analysis.extracted || {};
          const rawDetected = (ext.doc_type || "").toLowerCase() as VehicleDocType;
          const isValidDetected =
            rawDetected &&
            rawDetected !== "other" &&
            Object.prototype.hasOwnProperty.call(VEHICLE_DOC_META, rawDetected);

          const detectedExpiry =
            rawDetected === "insurance"
              ? ext.insurance_valid_upto
              : rawDetected === "puc"
              ? ext.puc_valid_upto
              : rawDetected === "fitness"
              ? ext.fitness_valid_upto
              : rawDetected === "permit"
              ? ext.permit_valid_upto
              : rawDetected === "tax"
              ? ext.tax_valid_upto
              : rawDetected === "rc"
              ? ext.rc_valid_upto
              : ext.expiry_date;

          const refNo =
            rawDetected === "insurance" ? ext.insurance_policy_number : ext.reference_number;
          const issuer =
            rawDetected === "insurance" ? ext.insurance_provider : ext.rto_office;

          // Collect all extracted details to keep existing vehicle record synchronized
          const updatableKeys = [
            "rc_valid_upto",
            "insurance_valid_upto",
            "insurance_provider",
            "insurance_policy_number",
            "puc_valid_upto",
            "registration_date",
            "owner_name",
            "financier_name",
            "chassis_number",
            "engine_number",
            "rto_office",
            "fuel_type",
            "color",
            "variant",
            ...(vehicle.is_commercial
              ? ["fitness_valid_upto", "permit_type", "permit_valid_upto", "tax_valid_upto"]
              : []),
          ] as const;

          const vehicleUpdates: Record<string, string | number> = {};
          for (const key of updatableKeys) {
            const val = ext[key];
            if (typeof val === "string" && val.trim() !== "") {
              vehicleUpdates[key] = val.trim();
            }
          }
          if (ext.manufacture_year && /^\d{4}$/.test(String(ext.manufacture_year).trim())) {
            vehicleUpdates.manufacture_year = Number(String(ext.manufacture_year).trim());
          }

          if (isValidDetected && rawDetected !== uploadDocType) {
            setDocTypeMismatch({
              file,
              selectedType: uploadDocType,
              detectedType: rawDetected,
              extractedExpiry: detectedExpiry || undefined,
              referenceNumber: refNo || undefined,
              issuerName: issuer || undefined,
              vehicleUpdates,
            });
            setIsUploadingDoc(false);
            if (uploadInputRef.current) uploadInputRef.current.value = "";
            return;
          }

          await performDocUpload(file, uploadDocType, {
            expiry: detectedExpiry || undefined,
            referenceNumber: refNo || undefined,
            issuerName: issuer || undefined,
            vehicleUpdates,
          });
          return;
        } catch {
          // Graceful fallback when AI scan unavailable
        }
      }

      await performDocUpload(file, uploadDocType);
    } finally {
      setIsUploadingDoc(false);
      if (uploadInputRef.current) uploadInputRef.current.value = "";
    }
  };

  const handleDownloadSingleDoc = async (doc: VehicleDocumentItem) => {
    if (!vehicle) return;
    try {
      const blob = await vehicleService.fetchDocumentBlob(vehicle.id, doc.id, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.original_filename || doc.title;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast("Document downloaded");
    } catch {
      showToast("Failed to download file");
    }
  };

  const handleDeleteDoc = async (doc: VehicleDocumentItem) => {
    if (!vehicle) return;
    try {
      await vehicleService.deleteDocument(vehicle.id, doc.id);
      showToast("Document deleted");
      if (previewDoc?.id === doc.id) setPreviewDoc(null);
      loadVehicle();
    } catch {
      showToast("Failed to delete document");
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout hideHeader isPopup>
        <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 gap-4">
          <BrandLogo className="h-11 w-auto animate-pulse" theme="vehicle" href="" />
          <div className="flex items-center gap-2 text-xs font-bold text-[#6B0F2B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#881337]" />
            <span>Loading vehicle garage card...</span>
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

  const vaultLabel =
    vehicle.ownership_type === "family_shared" && vehicle.family?.name
      ? vehicle.family.name
      : "My Garage";

  const hasAnyUploadedDoc = currentDocs.length > 0;

  return (
    <DashboardLayout hideHeader isPopup>
      {/* Hidden File Input for Direct Mandatory Slot Upload */}
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={(e) => handleFileSelected(e.target.files)}
      />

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
              onClick={() => setIsInspectionOpen(true)}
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
              onClick={() => setShareAction("download")}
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
              onClick={() => setShareAction("share")}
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

            {/* More Menu */}
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setIsMoreOpen((prev) => !prev)}
                aria-label="More vehicle options"
                aria-expanded={isMoreOpen}
                title="More Actions"
                className={cn(
                  "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)] flex items-center justify-center text-[#4A0D1D] hover:text-[#881337] transition-all cursor-pointer active:scale-95 touch-manipulation",
                  isMoreOpen && "ring-2 ring-[#881337]/15 border-[#ECCBD4] text-[#881337]"
                )}
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {isMoreOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-[#F7E5E9] p-1.5 z-40 animate-in fade-in zoom-in-95 duration-150 origin-top-right space-y-0.5">
                  <button
                    type="button"
                    disabled={!hasAnyUploadedDoc || isCopyingLink}
                    onClick={() => {
                      setIsMoreOpen(false);
                      handleCopyShareLink();
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[#4A0D1D] hover:bg-[#FCEEF1] flex items-center gap-2 cursor-pointer text-left disabled:opacity-40"
                  >
                    {isCopyingLink ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#881337] animate-spin" />
                    ) : isLinkCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5 text-[#881337]" />
                    )}
                    <span>{isLinkCopied ? "Link Copied!" : "Copy Secure Link"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreOpen(false);
                      setIsPhotoPickerOpen(true);
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[#4A0D1D] hover:bg-[#FCEEF1] flex items-center gap-2 cursor-pointer text-left"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#881337]" />
                    <span>Change Vehicle Photo</span>
                  </button>
                  <button
                    type="button"
                    disabled={isArchiving}
                    onClick={handleArchiveToggle}
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer text-left"
                  >
                    {vehicle.status === "archived" ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Restore Vehicle</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5 text-slate-500" />
                        <span>Archive Vehicle</span>
                      </>
                    )}
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreOpen(false);
                      setIsDeleteOpen(true);
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer text-left"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    <span>Delete Vehicle</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Hero Vehicle Card (Matches EmiDetailHeroCard structure) */}
        <div className="bg-white rounded-[24px] border border-[#F7E5E9] shadow-[0_6px_26px_-8px_rgba(74,13,29,0.10)] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 min-w-0 flex-1">
            {/* Vehicle Cutout Showcase Box (Dynamic White-to-Tint Gradient, No Drop Shadow) */}
            <div
              style={{
                background: thumbGradient.background,
                borderColor: thumbGradient.borderColor,
              }}
              className="relative w-full sm:w-44 h-32 sm:h-28 rounded-[20px] border flex items-center justify-center p-2.5 shrink-0 overflow-hidden"
            >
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
                <Bike className="w-12 h-12 text-[#881337]/75" />
              ) : vehicle.vehicle_class === "commercial_goods" ? (
                <Truck className="w-12 h-12 text-amber-700/80" />
              ) : (
                <Car className="w-12 h-12 text-[#881337]/75" />
              )}

              <button
                type="button"
                onClick={() => setIsPhotoPickerOpen(true)}
                title="Change vehicle photo"
                aria-label="Change vehicle photo"
                className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-white/95 hover:bg-white border border-[#F7E5E9] text-[#881337] flex items-center justify-center shadow-xs cursor-pointer transition-transform active:scale-95"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Vehicle Info */}
            <div className="min-w-0 space-y-2">
              <div className="flex items-center flex-wrap gap-1.5">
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

              <h1 className="text-xl sm:text-2xl lg:text-[26px] font-black text-[#4A0D1D] tracking-tight leading-tight truncate">
                {displayTitle}
              </h1>

              <div className="flex items-center flex-wrap gap-2.5 text-xs font-semibold text-[#8F5A66]">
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
            const hasFile = currentDocs.some((d) => d.doc_type === docType);
            const stats = computeValidityStats(expiry, DOC_CYCLE_DAYS[docType] || 365);

            return (
              <button
                key={docType}
                type="button"
                onClick={() => {
                  const found = currentDocs.find((d) => d.doc_type === docType);
                  if (found) {
                    setPreviewDoc(found);
                  } else {
                    triggerUpload(docType);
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

        {/* Unified 2-Tab Card (Same max-w-[1240px] width on every tab — exact EMI continuity!) */}
        <div className="mt-3.5 sm:mt-5 bg-white rounded-[24px] border border-[#F7E5E9] shadow-[0_4px_24px_-6px_rgba(74,13,29,0.08)] overflow-hidden">
          {/* Tab Strip */}
          <ScrollFadeRow
            className="border-b border-[#FCEEF1]"
            scrollClassName="px-4 sm:px-6 pt-3 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setActiveTab("documents")}
              className={cn(
                "px-4 py-2.5 text-xs sm:text-[13px] font-extrabold border-b-2 transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2",
                activeTab === "documents"
                  ? "border-[#881337] text-[#4A0D1D]"
                  : "border-transparent text-slate-400 hover:text-[#6B0F2B]"
              )}
            >
              <FileText className="w-4 h-4" />
              <span>Vehicle Papers</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FCEEF1] text-[#881337]">
                {currentDocs.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("specs")}
              className={cn(
                "px-4 py-2.5 text-xs sm:text-[13px] font-extrabold border-b-2 transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2",
                activeTab === "specs"
                  ? "border-[#881337] text-[#4A0D1D]"
                  : "border-transparent text-slate-400 hover:text-[#6B0F2B]"
              )}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Specs &amp; Alerts</span>
            </button>
          </ScrollFadeRow>

          {/* Tab 1: Vehicle Papers Checklist */}
          {activeTab === "documents" && (
            <div className="p-4 sm:p-6 space-y-4">
              {isUploadingDoc && (
                <div className="px-4 py-2.5 rounded-2xl bg-[#FCEEF1] border border-[#F7E5E9] flex items-center gap-2 text-xs font-bold text-[#6B0F2B]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#881337]" />
                  <span>Scanning &amp; encrypting document...</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {mandatoryDocTypes.map((docType) => {
                  const meta = VEHICLE_DOC_META[docType];
                  const uploaded = currentDocs.find((d) => d.doc_type === docType);
                  const expiry = uploaded?.expiry_date || getExpiryDateForDocType(vehicle, docType);
                  const stats = computeValidityStats(expiry, DOC_CYCLE_DAYS[docType] || 365);
                  const isExpired = stats.status === "expired";

                  return (
                    <div
                      key={docType}
                      className={cn(
                        "rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition-all",
                        uploaded
                          ? isExpired
                            ? "bg-rose-50/45 border-rose-200 shadow-[0_2px_14px_-4px_rgba(225,29,72,0.12)]"
                            : "bg-white border-[#F7E5E9]"
                          : "bg-[#FDF6F7]/65 border-dashed border-[#ECCBD4]"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs sm:text-[13px] font-black text-[#4A0D1D] truncate">
                            {meta.label}
                          </p>
                          <p className={cn("text-[11px] font-bold mt-0.5 truncate", stats.textClass)}>
                            {expiry
                              ? isExpired
                                ? `Expired on ${formatVehicleDate(expiry)}`
                                : `Valid till ${formatVehicleDate(expiry)}`
                              : "Expiry date not set"}
                          </p>
                        </div>
                        {uploaded ? (
                          isExpired ? (
                            <span className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-rose-100 text-rose-700 border border-rose-200 shrink-0">
                              Expired
                            </span>
                          ) : (
                            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                          )
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                            Missing
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 pt-1">
                        {uploaded ? (
                          isExpired ? (
                            <>
                              <button
                                type="button"
                                onClick={() => triggerUpload(docType)}
                                className="flex-1 h-8.5 rounded-xl btn-gradient-maroon text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-[0.98]"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                <span>Renew &amp; Upload</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(uploaded)}
                                title="View expired file"
                                aria-label="View expired file"
                                className="w-8.5 h-8.5 rounded-xl bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#6B0F2B] flex items-center justify-center cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadSingleDoc(uploaded)}
                                title="Download"
                                aria-label="Download"
                                className="w-8.5 h-8.5 rounded-xl bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDoc(uploaded)}
                                title="Delete file"
                                aria-label="Delete file"
                                className="w-8.5 h-8.5 rounded-xl bg-white hover:bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(uploaded)}
                                className="flex-1 h-8 rounded-xl bg-[#FCEEF1] hover:bg-[#F5D5DC] text-[#6B0F2B] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadSingleDoc(uploaded)}
                                title="Download"
                                aria-label="Download"
                                className="w-8 h-8 rounded-xl bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => triggerUpload(docType)}
                                title="Replace file"
                                aria-label="Replace file"
                                className="w-8 h-8 rounded-xl bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#6B0F2B] flex items-center justify-center cursor-pointer"
                              >
                                <Upload className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDoc(uploaded)}
                                title="Delete file"
                                aria-label="Delete file"
                                className="w-8 h-8 rounded-xl bg-white hover:bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )
                        ) : (
                          <button
                            type="button"
                            disabled={isUploadingDoc}
                            onClick={() => triggerUpload(docType)}
                            className="w-full h-8.5 rounded-xl btn-gradient-maroon text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99] disabled:opacity-50"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Upload {meta.shortLabel}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Extra / Additional Documents */}
              <div className="pt-2 border-t border-[#FCEEF1] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#8F5A66]">
                    Additional Documents ({extraDocs.length})
                  </h3>
                  <button
                    type="button"
                    disabled={isUploadingDoc}
                    onClick={() => triggerUpload("other")}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FCEEF1] hover:bg-[#F5D5DC] border border-[#F7E5E9] text-[#881337] text-[11px] font-extrabold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Paper</span>
                  </button>
                </div>

                {extraDocs.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {extraDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="px-3.5 py-2.5 rounded-2xl bg-[#FDF6F7] border border-[#F7E5E9] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#4A0D1D] truncate">
                            {doc.title || VEHICLE_DOC_META[doc.doc_type]?.label || "Document"}
                          </p>
                          <p className="text-[10.5px] font-semibold text-[#8F5A66] truncate">
                            {doc.original_filename || "Encrypted file"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            className="w-7.5 h-7.5 rounded-full bg-white border border-[#F7E5E9] text-[#881337] flex items-center justify-center cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadSingleDoc(doc)}
                            className="w-7.5 h-7.5 rounded-full bg-white border border-[#F7E5E9] text-[#881337] flex items-center justify-center cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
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
                <h3 className="text-xs font-black uppercase tracking-wider text-[#8F5A66]">
                  RC Specifications &amp; Ownership
                </h3>
                <button
                  type="button"
                  onClick={() => setRevealSensitive((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCEEF1] hover:bg-[#F5D5DC] text-[#881337] text-[11px] font-extrabold cursor-pointer"
                >
                  {revealSensitive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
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
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#8F5A66]">
                            {field.label}
                          </p>
                          <p className="text-xs sm:text-[13px] font-extrabold text-[#4A0D1D] truncate mt-0.5">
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
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#8F5A66]">
                    Additional Fields
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {vehicle.extra_fields.map((ef, idx) => (
                      <div
                        key={`${ef.label}-${idx}`}
                        className="rounded-2xl bg-white border border-[#F7E5E9] px-3.5 py-2.5"
                      >
                        <p className="text-[10px] font-bold uppercase text-[#8F5A66]">{ef.label}</p>
                        <p className="text-xs font-extrabold text-[#4A0D1D] mt-0.5">{ef.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extra Milestone Dates */}
              {Array.isArray(vehicle.milestone_dates) && vehicle.milestone_dates.length > 0 && (
                <div className="pt-3 border-t border-[#FCEEF1] space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#8F5A66]">
                    Extra Milestone Dates
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {vehicle.milestone_dates.map((m, idx) => (
                      <div
                        key={`${m.label}-${idx}`}
                        className="rounded-2xl bg-[#FDF6F7] border border-[#F7E5E9] px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Calendar className="w-4 h-4 text-[#881337] shrink-0" />
                          <span className="text-xs font-extrabold text-[#4A0D1D] truncate">
                            {m.label}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#881337] shrink-0">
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
                      <p className="text-[11.5px] font-semibold text-[#8F5A66]">
                        Automated Renewal Alerts
                      </p>
                      {isRemindersOn ? (
                        <>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Clock className="w-4 h-4 text-[#881337] shrink-0" />
                            <span className="text-sm font-black text-[#4A0D1D] tabular-nums">
                              {formatReminderTimeDisplay(effectiveReminderTime)}
                            </span>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-bold border",
                                isCustomTime
                                  ? "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]"
                                  : "bg-slate-50 text-slate-500 border-slate-200"
                              )}
                            >
                              {isCustomTime ? "Custom" : "Default"}
                            </span>
                          </div>
                          <p className="text-[11.5px] font-medium text-slate-500">
                            {isCustomTime ? "Custom time for this vehicle" : "From Reminder Settings"} • {daysSummary}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-bold text-slate-400">Disabled</p>
                          <p className="text-[11.5px] font-medium text-slate-400">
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
        </div>
      </div>

      {/* Download / Share Papers Modal (Single Focused Button) */}
      <VehicleShareDownloadModal
        vehicle={shareAction ? vehicle : null}
        action={shareAction ?? "download"}
        onClose={() => setShareAction(null)}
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
                  performDocUpload(m.file, m.detectedType, {
                    expiry: m.extractedExpiry,
                    referenceNumber: m.referenceNumber,
                    issuerName: m.issuerName,
                    vehicleUpdates: m.vehicleUpdates,
                  });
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
                  performDocUpload(m.file, m.selectedType, {
                    expiry: m.extractedExpiry,
                    referenceNumber: m.referenceNumber,
                    issuerName: m.issuerName,
                    vehicleUpdates: m.vehicleUpdates,
                  });
                }}
                className="w-full h-9 rounded-xl bg-[#FCEEF1] text-[#6B0F2B] text-xs font-bold cursor-pointer"
              >
                Save in {VEHICLE_DOC_META[docTypeMismatch.selectedType].shortLabel} anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#4A0D1D]/55 backdrop-blur-xs"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90vh] bg-white rounded-[24px] border border-[#F7E5E9] shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="px-4 py-3 bg-[#FDF6F7] border-b border-[#F7E5E9] flex items-center justify-between gap-3">
              <p className="text-sm font-black text-[#4A0D1D] truncate">
                {previewDoc.title || VEHICLE_DOC_META[previewDoc.doc_type]?.label}
              </p>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadSingleDoc(previewDoc)}
                  className="px-3 h-8 rounded-full bg-white border border-[#F7E5E9] text-[#881337] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="w-8 h-8 rounded-full bg-white border border-[#F7E5E9] text-[#6B0F2B] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-50 flex items-center justify-center min-h-[380px] overflow-auto">
              {isLoadingPreview || !previewUrl ? (
                <Loader2 className="w-7 h-7 animate-spin text-[#881337]" />
              ) : (previewDoc.mime_type || "").includes("pdf") ? (
                <iframe
                  src={previewUrl}
                  title={previewDoc.title}
                  className="w-full h-[70vh] border-0"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewUrl}
                  alt={previewDoc.title}
                  className="max-w-full max-h-[75vh] object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A0D1D]/45 backdrop-blur-xs"
          onClick={() => !isDeleting && setIsDeleteOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#FDF6F7] rounded-[24px] border border-[#F7E5E9] shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-[#4A0D1D]">Delete Vehicle?</h3>
                <p className="text-xs font-medium text-[#8F5A66] mt-1">
                  This permanently removes{" "}
                  <strong className="text-[#4A0D1D]">{displayTitle}</strong> (
                  {vehicle.formatted_plate}) along with all encrypted documents.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setIsDeleteOpen(false)}
                className="px-4 py-2 rounded-full bg-white border border-[#F7E5E9] text-xs font-bold text-[#6B0F2B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Full-Screen Inspection Mode Viewer */}
      {isInspectionOpen && (
        <VehicleInspectionViewer
          vehicle={vehicle}
          documents={currentDocs}
          onClose={() => setIsInspectionOpen(false)}
        />
      )}
    </DashboardLayout>
  );
}
