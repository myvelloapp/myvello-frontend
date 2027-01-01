"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AiScanProgressBar } from "@/components/common/AiScanProgressBar";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ShieldCheck, Clock, AlertTriangle, AlertCircle, FileWarning } from "lucide-react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Upload,
  Camera,
  Link2,
  Sparkles,
  Car,
  Bike,
  Truck,
  FileText,
  Loader2,
  X,
  RefreshCw,
  CheckCircle2,
  Plus,
  Trash2,
} from "@/components/icons/SolarIcons";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DeleteConfirmationModal } from "@/components/common/DeleteConfirmationModal";
import { BrandLogo } from "@/components/common/BrandLogo";
import { VehicleNumberPlate } from "@/components/vehicles/VehicleNumberPlate";
import { VehiclePhotoPickerModal } from "@/components/vehicles/VehiclePhotoPickerModal";
import { VehicleSuccessOverlay } from "@/components/vehicles/VehicleSuccessOverlay";
import { VehicleFormSkeleton } from "@/components/vehicles/VehicleFormSkeleton";
import { getQuickCache } from "@/lib/quickSync";
import { ReminderTimePickerPanel } from "@/components/common/ReminderTimePickerPanel";
import { CustomDatePicker } from "@/components/ui/CustomDatePicker";
import { MemberAvatarStack } from "@/components/common/MemberAvatarStack";
import { autoFetchAndCutoutVehicleImage } from "@/lib/vehicles/autoCarImage";
import { compressDocumentFile } from "@/lib/compressDocumentFile";
import {
  optimizeCutoutBlobToCompactWebp,
  removeVehicleBackground,
} from "@/lib/vehicles/backgroundRemoval";
import {
  buildVehicleThumbnailGradient,
  extractPastelTintHexFromBlob,
} from "@/lib/vehicles/tintGradient";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useAppNavigation } from "@/context/NavigationContext";
import { vehicleService } from "@/services/vehicleService";
import type { Vehicle } from "@/types/vehicle";
import { documentService } from "@/services/documentService";
import { familyService } from "@/services/familyService";
import {
  GROUP_FEATURE_CONFIG,
  mergeGroupFeature,
  normalizeGroupFeatures,
  splitFamiliesByFeature,
} from "@/lib/groupFeatures";
import { generateDocumentThumbnail, isPdfDocumentFile } from "@/lib/documents/documentThumbnail";

const CameraScannerModal = dynamic(
  () => import("@/components/capture/CameraScannerModal").then((mod) => mod.CameraScannerModal),
  { ssr: false }
);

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

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
import {
  FUEL_TYPES,
  VEHICLE_CLASS_META,
  VEHICLE_DOC_META,
  formatPlateLocal,
  formatVehicleDate,
} from "@/lib/vehicles/presets";
import {
  DEFAULT_REMINDER_TIME,
  formatReminderTimeDisplay,
  normalizeReminderTime,
} from "@/lib/reminderTimes";
import type { VehicleClass, VehicleDocType, VehicleDocumentItem } from "@/types/vehicle";
import { cn } from "@/lib/utils";

const VEHICLE_CLASSES: VehicleClass[] = [
  "private_car",
  "two_wheeler",
  "commercial_taxi",
  "commercial_goods",
];

const WIZARD_STEPS = [
  { id: 1 as const, title: "Document Upload" },
  { id: 2 as const, title: "Vehicle Details" },
  { id: 3 as const, title: "Dates & Alerts" },
];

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

function ClassGlyph({ cls, className }: { cls: VehicleClass; className?: string }) {
  if (cls === "two_wheeler") return <Bike className={className} />;
  if (cls === "commercial_goods") return <Truck className={className} />;
  return <Car className={className} />;
}

function VehicleDocTypeDropdown({
  value,
  disabled,
  onChange,
}: {
  value: VehicleDocType;
  disabled?: boolean;
  onChange: (next: VehicleDocType) => void;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const openMenu = () => {
    if (disabled || !triggerRef.current) return;
    setRect(triggerRef.current.getBoundingClientRect());
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    const onScrollOrResize = () => setIsOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [isOpen]);

  const currentLabel = VEHICLE_DOC_META[value]?.shortLabel || value.toUpperCase();
  const menuHeight = 292;
  const openUpward =
    rect !== null && typeof window !== "undefined"
      ? rect.bottom + 6 + menuHeight > window.innerHeight - 16
      : false;
  const menuLeft =
    rect !== null && typeof window !== "undefined"
      ? Math.max(12, Math.min(rect.left, window.innerWidth - 184))
      : 12;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={openMenu}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Document type"
        className="inline-flex items-center gap-1 text-[10.5px] font-bold bg-[#FDF6F7] hover:bg-[#FCEEF1] border border-[#F7E5E9] rounded-lg px-2 py-0.5 text-[#6B0F2B] cursor-pointer focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <span>{currentLabel}</span>
        <ChevronDown
          className={cn(
            "w-3 h-3 text-[#881337] transition-transform duration-150",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen &&
        rect &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[120]">
            {/* Theme-colored blurred backdrop overlay */}
            <div
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-[#4A0D1D]/45 backdrop-blur-xs animate-in fade-in duration-150"
            />

            {/* Highlighted anchor pill directly above blur */}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                top: rect.top,
                left: rect.left,
                height: rect.height,
              }}
              className="fixed z-[121] inline-flex items-center gap-1 text-[10.5px] font-black bg-white border border-[#E5A4B4] rounded-lg px-2 py-0.5 text-[#4A0D1D] shadow-[0_6px_18px_-4px_rgba(74,13,29,0.32)] cursor-pointer"
            >
              <span>{currentLabel}</span>
              <ChevronDown className="w-3 h-3 text-[#881337] rotate-180" />
            </button>

            {/* Anchored custom maroon menu */}
            <div
              role="listbox"
              style={{
                left: menuLeft,
                width: 172,
                ...(openUpward
                  ? { bottom: window.innerHeight - rect.top + 6 }
                  : { top: rect.bottom + 6 }),
              }}
              className="fixed z-[122] bg-white rounded-2xl border border-[#F7E5E9] shadow-[0_18px_40px_-10px_rgba(74,13,29,0.34)] p-1.5 space-y-0.5 animate-in fade-in zoom-in-95 duration-150"
            >
              {Object.values(VEHICLE_DOC_META).map((m) => {
                const selected = m.key === value;
                return (
                  <button
                    key={m.key}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(m.key);
                      setIsOpen(false);
                    }}
                    className={cn(
                      "w-full px-2.5 py-2 rounded-xl text-[12px] flex items-center justify-between gap-2 text-left cursor-pointer transition-colors",
                      selected
                        ? "bg-[#FCEEF1] text-[#881337] font-extrabold"
                        : "text-[#4A0D1D] font-semibold hover:bg-[#FDF6F7]"
                    )}
                  >
                    <span className="truncate">{m.shortLabel}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-[#881337] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

function ExistingVehicleDocThumb({
  vehicleId,
  doc,
}: {
  vehicleId: number | null;
  doc: VehicleDocumentItem;
}) {
  const isPdf =
    (doc.mime_type || "").toLowerCase().includes("pdf") ||
    (doc.original_filename || "").toLowerCase().endsWith(".pdf");
  const isImage = !isPdf && (doc.mime_type || "").toLowerCase().startsWith("image/");
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!vehicleId || !isImage) return;
    let cancelled = false;
    let objectUrl: string | null = null;

    vehicleService
      .fetchDocumentBlob(vehicleId, doc.id)
      .then((blob) => {
        if (cancelled || !blob || blob.size === 0) return;
        objectUrl = URL.createObjectURL(blob);
        setThumbUrl(objectUrl);
      })
      .catch(() => {
        // Fallback to static icon silently
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [vehicleId, doc.id, isImage]);

  return (
    <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#F7E5E9] bg-[#FDF6F7] shrink-0 flex items-center justify-center relative">
      {thumbUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={thumbUrl}
          alt={doc.title || doc.original_filename || doc.doc_type}
          className="w-full h-full object-cover"
        />
      ) : (
        <FileText className="w-6 h-6 text-[#881337]" />
      )}
      {isPdf && (
        <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#4A0D1D]/85 text-white text-[8px] font-black leading-tight">
          PDF
        </span>
      )}
    </div>
  );
}

export function VehicleFormWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editIdParam = searchParams.get("edit");
  const editId = editIdParam ? Number(editIdParam) : null;
  const isEditMode = Boolean(editId && !Number.isNaN(editId) && editId > 0);
  const backHref = isEditMode ? `/vehicles/${editId}` : "/vehicles";

  const { user } = useAuth();
  const { families, activeWorkspace, refreshWorkspaces } = useWorkspace();
  const { showToast } = useToast();
  const { goBack } = useAppNavigation();

  const userDefaultReminderTime =
    normalizeReminderTime(user?.notification_preferences?.default_reminder_time) ||
    DEFAULT_REMINDER_TIME;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const customPhotoInputRef = useRef<HTMLInputElement>(null);
  const reminderTimeRef = useRef<HTMLDivElement>(null);
  const stagedPreviewUrlsRef = useRef<string[]>([]);
  const attemptedImageKeysRef = useRef<Set<string>>(new Set());

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(() => {
    const s = parseInt(searchParams.get("step") || "", 10);
    return s === 2 || s === 3 ? s : 1;
  });
  const [isPopupExiting, setIsPopupExiting] = useState(false);

  // Loading & Async States
  const [isLoadingEdit, setIsLoadingEdit] = useState(isEditMode);
  const [isScanning, setIsScanning] = useState(false);
  const [isFetchingLink, setIsFetchingLink] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successCelebration, setSuccessCelebration] = useState<{
    vehicleName: string;
    plateNumber: string;
    isEdit: boolean;
  } | null>(null);

  // Step 1 Upload / Camera / Add from a link States
  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState(false);
  const [isPhotoPickerOpen, setIsPhotoPickerOpen] = useState(false);
  const [isLinkDrawerOpen, setIsLinkDrawerOpen] = useState(false);
  const [linkInput, setLinkInput] = useState("");
  const [linkFetchError, setLinkFetchError] = useState<string | null>(null);
  const [detectionStatus, setDetectionStatus] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [autoMatchedCount, setAutoMatchedCount] = useState(0);

  // Multi-document staging from AI Smart Scan (doc_type is always auto-detected by engine)
  const [stagedDocs, setStagedDocs] = useState<
    Array<{
      id: string;
      file: File;
      docType: VehicleDocType;
      previewUrl: string | null;
      pageCount?: number;
    }>
  >([]);
  // Existing saved documents when editing a vehicle
  const [existingDocs, setExistingDocs] = useState<VehicleDocumentItem[]>([]);
  const [deletingExistingDocId, setDeletingExistingDocId] = useState<number | null>(null);
  const [deleteExistingDocTarget, setDeleteExistingDocTarget] = useState<VehicleDocumentItem | null>(null);

  // Duplicate Vehicle Guard (matches EMI / Documents standard)
  const [allowDuplicateAnyway, setAllowDuplicateAnyway] = useState(false);
  const [duplicateVehicleMatch, setDuplicateVehicleMatch] = useState<{
    match_reason: string;
    existing_vehicle: {
      id: number;
      registration_number: string;
      formatted_plate: string;
      nickname?: string | null;
      maker?: string | null;
      model?: string | null;
      vehicle_class: string;
      owner_name?: string | null;
      rto_office?: string | null;
      status: string;
    };
  } | null>(null);

  // AI Vehicle Cutout PNG State (Public Google/Wikimedia Cache ONLY)
  const [vehicleImageUrl, setVehicleImageUrl] = useState<string | null>(null);
  const [vehicleDominantTint, setVehicleDominantTint] = useState<string | null>(null);
  const [catalogImageSlug, setCatalogImageSlug] = useState<string | null>(null);
  const [isAutoFetchingPhoto, setIsAutoFetchingPhoto] = useState(false);
  const [autoPhotoStatus, setAutoPhotoStatus] = useState<string | null>(null);
  const [autoPhotoProgress, setAutoPhotoProgress] = useState<number | null>(null);

  // Private User-Uploaded Own Vehicle Photo (NEVER shared into global catalog!)
  const [customPhotoFile, setCustomPhotoFile] = useState<File | null>(null);
  const [isUploadingCustomPhoto, setIsUploadingCustomPhoto] = useState(false);

  // Step 2 Accordion / Toggle States
  const [isClassMenuOpen, setIsClassMenuOpen] = useState(false);
  const [isFuelMenuOpen, setIsFuelMenuOpen] = useState(false);
  const [showOptionalSpecs, setShowOptionalSpecs] = useState(isEditMode);

  // Step 3 Dropdown States
  const [isReminderTimeOpen, setIsReminderTimeOpen] = useState(false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [showOtherGarageGroups, setShowOtherGarageGroups] = useState(false);
  const [enablingGarageFamilyId, setEnablingGarageFamilyId] = useState<number | null>(null);
  const [garageGroupError, setGarageGroupError] = useState<string | null>(null);

  // Form Fields
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [vehicleClass, setVehicleClass] = useState<VehicleClass>("private_car");
  const [hasSelectedVehicleClass, setHasSelectedVehicleClass] = useState(isEditMode);
  const [rtoOffice, setRtoOffice] = useState("");
  const [nickname, setNickname] = useState("");
  const [maker, setMaker] = useState("");
  const [model, setModel] = useState("");
  const [variant, setVariant] = useState("");
  const [fuelType, setFuelType] = useState("");
  const [color, setColor] = useState("");
  const [manufactureYear, setManufactureYear] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [financierName, setFinancierName] = useState("");
  const [chassisNumber, setChassisNumber] = useState("");
  const [engineNumber, setEngineNumber] = useState("");
  const [odometerKm, setOdometerKm] = useState("");

  // Dates
  const [registrationDate, setRegistrationDate] = useState("");
  const [rcValidUpto, setRcValidUpto] = useState("");
  const [insuranceProvider, setInsuranceProvider] = useState("");
  const [insurancePolicyNumber, setInsurancePolicyNumber] = useState("");
  const [insuranceValidUpto, setInsuranceValidUpto] = useState("");
  const [pucValidUpto, setPucValidUpto] = useState("");
  const [fitnessValidUpto, setFitnessValidUpto] = useState("");
  const [permitType, setPermitType] = useState("");
  const [permitValidUpto, setPermitValidUpto] = useState("");
  const [taxValidUpto, setTaxValidUpto] = useState("");

  // Ownership & Reminders
  const [ownershipType, setOwnershipType] = useState<"personal" | "family_shared">(
    activeWorkspace.type === "family" ? "family_shared" : "personal"
  );
  const [familyId, setFamilyId] = useState<number | null>(
    activeWorkspace.type === "family" && typeof activeWorkspace.id === "number"
      ? activeWorkspace.id
      : null
  );
  const [reminderDays, setReminderDays] = useState<number[]>([30, 15, 7, 1, 0]);
  const [reminderTime, setReminderTime] = useState<string>(userDefaultReminderTime);
  const [isUsingDefaultReminderTime, setIsUsingDefaultReminderTime] = useState(true);
  const [notes, setNotes] = useState("");
  const [extraFields, setExtraFields] = useState<
    Array<{ id: string; label: string; value: string }>
  >([]);
  const [customDates, setCustomDates] = useState<
    Array<{ id: string; label: string; date: string }>
  >([]);

  const isCommercial =
    vehicleClass === "commercial_taxi" || vehicleClass === "commercial_goods";
  const isBusyMedia =
    isScanning || isFetchingLink || isAutoFetchingPhoto || isUploadingCustomPhoto;
  const classMeta = VEHICLE_CLASS_META[vehicleClass];
  const currentStepTitle =
    WIZARD_STEPS.find((s) => s.id === currentStep)?.title || "Plate & Documents";

  const { scoped: vehicleFamilies, enableableOther: otherOwnedFamilies } = useMemo(
    () => splitFamiliesByFeature(families, "vehicle"),
    [families]
  );

  const selectedFamily = useMemo(
    () => families.find((f) => f.id === familyId) || null,
    [families, familyId]
  );

  // Clean up all staged object URLs on unmount
  useEffect(() => {
    const urlsRef = stagedPreviewUrlsRef;
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
    };
  }, []);

  const firstStagedImagePreview = useMemo(
    () => stagedDocs.find((d) => Boolean(d.previewUrl))?.previewUrl || null,
    [stagedDocs]
  );

  const attachedDocTypesSet = useMemo(
    () =>
      new Set<VehicleDocType>([
        ...existingDocs.map((d) => d.doc_type),
        ...stagedDocs.map((d) => d.docType),
      ]),
    [existingDocs, stagedDocs]
  );

  const missingStagedMandatory = useMemo(
    () => classMeta.mandatoryDocs.filter((dt) => !attachedDocTypesSet.has(dt)),
    [classMeta.mandatoryDocs, attachedDocTypesSet]
  );

  // Escape key closes popup wizard
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isReminderTimeOpen) {
          setIsReminderTimeOpen(false);
          return;
        }
        setIsPopupExiting(true);
        setTimeout(() => {
          goBack({ fallback: backHref });
        }, 180);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isReminderTimeOpen, backHref, goBack]);

  // Load existing vehicle in edit mode (0ms instant hydration from quickCache + silent background refresh)
  useEffect(() => {
    if (!isEditMode || !editId) return;
    let cancelled = false;

    const applyVehicle = (v: Vehicle) => {
      setRegistrationNumber(v.formatted_plate || v.registration_number);
      setVehicleClass(v.vehicle_class);
      setHasSelectedVehicleClass(true);
      setRtoOffice(v.rto_office || "");
      setNickname(v.nickname || "");
      setMaker(v.maker || "");
      setModel(v.model || "");
      setCatalogImageSlug(v.catalog_image_slug || null);
      setVehicleImageUrl(v.image_url || null);
      setVehicleDominantTint(v.dominant_tint || null);
      setVariant(v.variant || "");
      setFuelType(v.fuel_type || "");
      setColor(v.color || "");
      setManufactureYear(v.manufacture_year ? String(v.manufacture_year) : "");
      setOwnerName(v.owner_name || "");
      setFinancierName(v.financier_name || "");
      setChassisNumber(v.chassis_number || "");
      setEngineNumber(v.engine_number || "");
      setOdometerKm(v.odometer_km ? String(v.odometer_km) : "");
      setRegistrationDate(v.registration_date || "");
      setRcValidUpto(v.rc_valid_upto || "");
      setInsuranceProvider(v.insurance_provider || "");
      setInsurancePolicyNumber(v.insurance_policy_number || "");
      setInsuranceValidUpto(v.insurance_valid_upto || "");
      setPucValidUpto(v.puc_valid_upto || "");
      setFitnessValidUpto(v.fitness_valid_upto || "");
      setPermitType(v.permit_type || "");
      setPermitValidUpto(v.permit_valid_upto || "");
      setTaxValidUpto(v.tax_valid_upto || "");
      setOwnershipType(v.ownership_type);
      setFamilyId(v.family_id || null);
      if (v.reminder_enabled === false) {
        setReminderDays([]);
      } else if (Array.isArray(v.reminder_days_before)) {
        const normalizedDays = Array.from(
          new Set(
            v.reminder_days_before
              .map((d) => Number(d))
              .filter((d) => Number.isFinite(d) && d >= 0)
          )
        ).sort((a, b) => b - a);
        setReminderDays(normalizedDays);
      }
      if (v.reminder_time) {
        const loadedTime = normalizeReminderTime(v.reminder_time) || userDefaultReminderTime;
        setReminderTime(loadedTime);
        setIsUsingDefaultReminderTime(loadedTime === userDefaultReminderTime);
      } else {
        setReminderTime(userDefaultReminderTime);
        setIsUsingDefaultReminderTime(true);
      }
      setNotes(v.notes || "");
      setExistingDocs((v.documents || []).filter((d) => d.is_current !== false));
      if (Array.isArray(v.extra_fields)) {
        setExtraFields(
          v.extra_fields.map((f, idx) => ({
            id: `ef-${idx}-${f.label}`,
            label: f.label || "",
            value: f.value || "",
          }))
        );
      }
      if (Array.isArray(v.milestone_dates)) {
        setCustomDates(
          v.milestone_dates.map((d, idx) => ({
            id: `md-${idx}-${d.label}`,
            label: d.label || "",
            date: d.date || "",
          }))
        );
      }
    };

    const cached = getQuickCache<Vehicle>(`vehicle_detail:${editId}`);
    if (cached) {
      applyVehicle(cached);
      setIsLoadingEdit(false);
    }

    vehicleService
      .getVehicle(editId)
      .then((v) => {
        if (cancelled) return;
        applyVehicle(v);
      })
      .catch(() => {
        if (!cancelled && !cached) {
          showToast("Could not load vehicle details");
          router.push("/vehicles");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingEdit(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEditMode, editId, router, showToast, userDefaultReminderTime]);

  // Silent zero-click auto-fetch: Global Cache (canonical match) -> Serper.dev (Wikimedia off by default)
  // Guarded with attemptedImageKeysRef so each model is only resolved ONCE per wizard session!
  useEffect(() => {
    if (isEditMode) return;
    const m = maker.trim();
    const mod = model.trim();
    if (!m || !mod || vehicleImageUrl || isLoadingEdit) return;
    const normKey = `${m.toLowerCase()}|${mod.toLowerCase()}`;
    if (attemptedImageKeysRef.current.has(normKey)) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (attemptedImageKeysRef.current.has(normKey)) return;
      attemptedImageKeysRef.current.add(normKey);
      setIsAutoFetchingPhoto(true);
      setAutoPhotoStatus("Checking garage image cache...");
      setAutoPhotoProgress(2);
      const res = await autoFetchAndCutoutVehicleImage({
        maker: m,
        model: mod,
        variant,
        color,
        year: manufactureYear,
        vehicleClass,
        vehicleId: undefined,
        onStatus: (label) => {
          if (!cancelled) setAutoPhotoStatus(label);
        },
        onProgress: (percent) => {
          if (!cancelled) setAutoPhotoProgress(percent);
        },
      });
      if (!cancelled) {
        if (res?.imageUrl) {
          setVehicleImageUrl(res.imageUrl);
          setVehicleDominantTint(res.dominantTint ?? null);
          if (res.slug) setCatalogImageSlug(res.slug);
        }
        setIsAutoFetchingPhoto(false);
        setAutoPhotoStatus(null);
        setAutoPhotoProgress(null);
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [maker, model, variant, color, manufactureYear, vehicleClass, vehicleImageUrl, isLoadingEdit, editId]);

  // Debounced server-side duplicate check against user's Garage (create mode only)
  useEffect(() => {
    if (isEditMode) {
      setDuplicateVehicleMatch(null);
      return;
    }
    const cleanPlate = registrationNumber.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    if (cleanPlate.length < 4) {
      setDuplicateVehicleMatch(null);
      setAllowDuplicateAnyway(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      vehicleService
        .checkDuplicate(cleanPlate)
        .then((res) => {
          if (cancelled) return;
          setDuplicateVehicleMatch(res.duplicate && res.data ? res.data : null);
        })
        .catch(() => {
          // Non-blocking: backend store() still enforces 409 duplicate protection
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isEditMode, registrationNumber]);

  const handleClosePopup = () => {
    setIsPopupExiting(true);
    setTimeout(() => {
      goBack({ fallback: backHref });
    }, 180);
  };

  const applyExtractedFields = (ext: Record<string, string>, onlyFillEmpty = false): { matched: number; detectedDocType: VehicleDocType | null } => {
    let matched = 0;
    const setIf = (current: string, next: string | undefined, setter: (v: string) => void) => {
      if (!next) return;
      if (onlyFillEmpty && current.trim() !== "") return;
      setter(next);
      matched += 1;
    };
    setIf(
      registrationNumber,
      ext.registration_number ? formatPlateLocal(ext.registration_number) : undefined,
      setRegistrationNumber
    );
    if (ext.vehicle_class && VEHICLE_CLASSES.includes(ext.vehicle_class as VehicleClass)) {
      if (!onlyFillEmpty || !maker.trim()) {
        setVehicleClass(ext.vehicle_class as VehicleClass);
        setHasSelectedVehicleClass(true);
        matched += 1;
      }
    }
    setIf(maker, ext.maker, setMaker);
    setIf(model, ext.model, setModel);
    setIf(variant, ext.variant, setVariant);
    setIf(fuelType, ext.fuel_type, setFuelType);
    setIf(color, ext.color, setColor);
    setIf(manufactureYear, ext.manufacture_year ? String(ext.manufacture_year) : undefined, setManufactureYear);
    setIf(ownerName, ext.owner_name, setOwnerName);
    setIf(financierName, ext.financier_name, setFinancierName);
    setIf(chassisNumber, ext.chassis_number, setChassisNumber);
    setIf(engineNumber, ext.engine_number, setEngineNumber);
    setIf(registrationDate, ext.registration_date, setRegistrationDate);
    setIf(rcValidUpto, ext.rc_valid_upto, setRcValidUpto);
    setIf(insuranceProvider, ext.insurance_provider, setInsuranceProvider);
    setIf(insurancePolicyNumber, ext.insurance_policy_number, setInsurancePolicyNumber);
    setIf(insuranceValidUpto, ext.insurance_valid_upto, setInsuranceValidUpto);
    setIf(pucValidUpto, ext.puc_valid_upto, setPucValidUpto);
    setIf(fitnessValidUpto, ext.fitness_valid_upto, setFitnessValidUpto);
    setIf(permitType, ext.permit_type, setPermitType);
    setIf(permitValidUpto, ext.permit_valid_upto, setPermitValidUpto);
    setIf(taxValidUpto, ext.tax_valid_upto, setTaxValidUpto);
    setIf(rtoOffice, ext.rto_office, setRtoOffice);

    const detectedDocType: VehicleDocType | null =
      ext.doc_type && Object.prototype.hasOwnProperty.call(VEHICLE_DOC_META, ext.doc_type)
        ? (ext.doc_type as VehicleDocType)
        : null;

    setAutoMatchedCount((prev) => (onlyFillEmpty ? prev + matched : matched));
    return { matched, detectedDocType };
  };

  // Removed unused Lookup RTO / Open Parivahan / Paste Vahan Text helpers in favor of Camera / Upload / Add from Link

  const handleImportFromLink = async () => {
    const raw = linkInput.trim();
    if (!isValidHttpUrl(raw)) {
      setLinkFetchError("Please enter a valid http(s) URL (Google Drive, Dropbox, PDF, or image link).");
      return;
    }
    setIsFetchingLink(true);
    setLinkFetchError(null);
    setScanError(null);
    setDetectionStatus("Fetching document from link...");

    try {
      const res = await documentService.importFromLink(raw);
      if (res.kind === "file") {
        const file = base64ToFile(res.base64, res.filename || "vehicle-document.pdf", res.mime_type || "application/pdf");
        setIsLinkDrawerOpen(false);
        setLinkInput("");
        await handleAiScanFiles([file]);
      } else {
        const parsed = await vehicleService.parseVehicleText(
          `${res.title || ""}\n${res.description || ""}\n${res.text_excerpt || ""}`
        );
        const count = parsed.extracted ? applyExtractedFields(parsed.extracted, stagedDocs.length > 0).matched : 0;
        if (parsed.rto?.rto_office && !rtoOffice) setRtoOffice(parsed.rto.rto_office);
        if (count > 0) {
          setDetectionStatus(`Auto-Detected ${count} field${count > 1 ? "s" : ""} from link`);
          setIsLinkDrawerOpen(false);
          setLinkInput("");
          showToast(`Imported ${count} vehicle field(s) from link!`);
        } else {
          setDetectionStatus(null);
          setLinkFetchError("Could not extract vehicle details from that webpage. Try a direct PDF/image link.");
        }
      }
    } catch (err: unknown) {
      setDetectionStatus(null);
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not fetch this link. Ensure it is publicly accessible.";
      setLinkFetchError(msg);
    } finally {
      setIsFetchingLink(false);
    }
  };

  /**
   * Handle user uploading their OWN vehicle photo via the corner camera button.
   * PRIVACY GUARANTEE: NEVER calls saveCatalogImage or enters vehicle_catalog_images!
   */
  const handleCustomOwnPhotoSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const rawFile = files[0];
    setIsUploadingCustomPhoto(true);
    setAutoPhotoStatus("Processing your photo privately...");
    setAutoPhotoProgress(5);

    try {
      let processed: File;
      try {
        processed = await removeVehicleBackground(rawFile, "my-vehicle", (p) => {
          setAutoPhotoStatus(p.stage);
          setAutoPhotoProgress(p.percent);
        });
      } catch {
        processed = await optimizeCutoutBlobToCompactWebp(rawFile, "my-vehicle");
      }

      // Always stage locally & upload privately to the vehicle only when user clicks Save
      const tintHex = await extractPastelTintHexFromBlob(processed);
      setCustomPhotoFile(processed);
      setCatalogImageSlug(null);
      const preview = URL.createObjectURL(processed);
      setVehicleImageUrl(preview);
      setVehicleDominantTint(tintHex);
      showToast(
        isEditMode
          ? "Photo ready — click Save Changes to update!"
          : "Your photo is set privately for this vehicle only!"
      );
    } catch {
      showToast("Could not process your photo. Please try another image.");
    } finally {
      setIsUploadingCustomPhoto(false);
      setAutoPhotoStatus(null);
      setAutoPhotoProgress(null);
      if (customPhotoInputRef.current) customPhotoInputRef.current.value = "";
    }
  };

  const handleRemoveStagedDoc = (docId: string) => {
    setStagedDocs((prev) => {
      const target = prev.find((d) => d.id === docId);
      if (target?.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(target.previewUrl);
        stagedPreviewUrlsRef.current = stagedPreviewUrlsRef.current.filter(
          (u) => u !== target.previewUrl
        );
      }
      return prev.filter((d) => d.id !== docId);
    });
  };

  const handleUpdateStagedDocType = (docId: string, nextType: VehicleDocType) => {
    setStagedDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, docType: nextType } : d))
    );
  };

  const handleAiScanFiles = async (
    fileList: FileList | File[] | null,
    explicitDocType?: VehicleDocType
  ) => {
    if (!fileList) return;
    const files = Array.from(fileList).slice(0, Math.max(1, 8 - stagedDocs.length));
    if (files.length === 0) return;

    const hadExistingDocs = stagedDocs.length > 0;
    const defaultType: VehicleDocType = explicitDocType || (hadExistingDocs ? "other" : "rc");
    const newEntries = files.map((file, idx) => {
      const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
      if (previewUrl) stagedPreviewUrlsRef.current.push(previewUrl);
      return {
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        docType: defaultType,
        previewUrl,
      };
    });

    setStagedDocs((prev) => [...prev, ...newEntries].slice(0, 8));

    // Render crisp Page-1 thumbnails for PDFs asynchronously (exact match to Documents module)
    newEntries.forEach((entry) => {
      if (!isPdfDocumentFile(entry.file)) return;
      generateDocumentThumbnail(entry.file)
        .then(({ previewDataUrl, pageCount }) => {
          if (!previewDataUrl && pageCount <= 1) return;
          setStagedDocs((prev) =>
            prev.map((d) =>
              d.id === entry.id
                ? { ...d, previewUrl: previewDataUrl ?? d.previewUrl, pageCount }
                : d
            )
          );
        })
        .catch(() => {});
    });

    setIsScanning(true);
    setIsLinkDrawerOpen(false);
    setLinkFetchError(null);
    setScanError(null);
    setFormError(null);
    setDetectionStatus("Scanning with Gemini Vision AI...");

    try {
      const res = await vehicleService.analyzeVehicleDocuments(files.slice(0, 4));
      const { matched: count, detectedDocType } = res.extracted
        ? applyExtractedFields(res.extracted, hadExistingDocs)
        : { matched: 0, detectedDocType: null };

      // Auto-tag newly added doc(s) when user didn't pick an explicit slot
      if (!explicitDocType && detectedDocType) {
        const idsToTag = new Set(newEntries.map((e) => e.id));
        setStagedDocs((prev) =>
          prev.map((d) => (idsToTag.has(d.id) ? { ...d, docType: detectedDocType } : d))
        );
      }

      if (res.rto?.rto_office && !rtoOffice) setRtoOffice(res.rto.rto_office);
      setDetectionStatus(
        count > 0
          ? `Auto-Detected ${count} field${count > 1 ? "s" : ""} via Gemini Vision AI`
          : "Document attached — review details in Step 2"
      );
      showToast(
        explicitDocType
          ? `${VEHICLE_DOC_META[explicitDocType].shortLabel} attached & scanned!`
          : "AI Vision extracted vehicle details!"
      );
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "AI scan could not read this file. You can continue manually in Step 2.";
      setScanError(message);
      setDetectionStatus(null);
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAiScanRef = useRef(handleAiScanFiles);
  useEffect(() => {
    handleAiScanRef.current = handleAiScanFiles;
  });

  // Global Ctrl+V screenshot paste support on Add Vehicle wizard
  useEffect(() => {
    if (isEditMode) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].type.startsWith("image/")) {
          const f = items[i].getAsFile();
          if (f) {
            imageFiles.push(new File([f], `vehicle-paste-${Date.now()}.png`, { type: f.type }));
          }
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        setIsLinkDrawerOpen(false);
        handleAiScanRef.current(imageFiles);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [isEditMode]);

  const validateStep = (step: 1 | 2 | 3): boolean => {
    setFormError(null);
    if (step === 2 && registrationNumber.trim().length < 4) {
      setFormError("Please enter a valid vehicle registration number (e.g. KL 11 AB 1234).");
      return false;
    }
    if (step === 3 && ownershipType === "family_shared" && !familyId) {
      setFormError("Please select a shared group or switch to Personal Garage.");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    setCurrentStep((prev) => (prev === 1 ? 2 : 3));
  };

  const handlePrev = () => {
    setFormError(null);
    setCurrentStep((prev) => (prev === 3 ? 2 : 1));
  };

  const toggleReminderDay = (days: number) => {
    setReminderDays((prev) =>
      prev.includes(days) ? prev.filter((d) => d !== days) : [...prev, days]
    );
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;

    if (!isEditMode && duplicateVehicleMatch && !allowDuplicateAnyway) {
      setFormError(
        `Duplicate prevented: '${duplicateVehicleMatch.existing_vehicle.formatted_plate}' already exists in your Garage. Open the existing vehicle or check "Create a separate duplicate vehicle anyway" below the warning.`
      );
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const effectiveTime = isUsingDefaultReminderTime
      ? userDefaultReminderTime
      : normalizeReminderTime(reminderTime) || userDefaultReminderTime;

    const cleanExtraFields = extraFields
      .map((f) => ({ label: f.label.trim(), value: f.value.trim() }))
      .filter((f) => f.label !== "" && f.value !== "");
    const cleanMilestoneDates = customDates
      .map((d) => ({ label: d.label.trim(), date: d.date.trim() }))
      .filter((d) => d.label !== "" && /^\d{4}-\d{2}-\d{2}$/.test(d.date));

    const payload: Record<
      string,
      | string
      | number
      | boolean
      | null
      | number[]
      | Array<{ label: string; value: string }>
      | Array<{ label: string; date: string }>
    > = {
      ownership_type: ownershipType,
      family_id: ownershipType === "family_shared" ? familyId : null,
      registration_number: registrationNumber.trim().toUpperCase(),
      vehicle_class: vehicleClass,
      rto_office: rtoOffice.trim() || null,
      nickname: nickname.trim() || null,
      maker: maker.trim() || null,
      model: model.trim() || null,
      catalog_image_slug: catalogImageSlug || null,
      variant: variant.trim() || null,
      fuel_type: fuelType.trim() || null,
      color: color.trim() || null,
      manufacture_year: manufactureYear ? Number(manufactureYear) : null,
      owner_name: ownerName.trim() || null,
      financier_name: financierName.trim() || null,
      chassis_number: chassisNumber.trim() || null,
      engine_number: engineNumber.trim() || null,
      odometer_km: odometerKm ? Number(odometerKm) : null,
      registration_date: registrationDate || null,
      rc_valid_upto: rcValidUpto || null,
      insurance_provider: insuranceProvider.trim() || null,
      insurance_policy_number: insurancePolicyNumber.trim() || null,
      insurance_valid_upto: insuranceValidUpto || null,
      puc_valid_upto: pucValidUpto || null,
      fitness_valid_upto: isCommercial ? fitnessValidUpto || null : null,
      permit_type: isCommercial ? permitType.trim() || null : null,
      permit_valid_upto: isCommercial ? permitValidUpto || null : null,
      tax_valid_upto: isCommercial ? taxValidUpto || null : null,
      reminder_enabled: reminderDays.length > 0,
      reminder_days_before: Array.from(
        new Set(reminderDays.map((d) => Number(d)).filter((d) => Number.isFinite(d) && d >= 0))
      ).sort((a, b) => b - a),
      reminder_time: effectiveTime,
      notes: notes.trim() || null,
      ...(cleanExtraFields.length > 0 || isEditMode ? { extra_fields: cleanExtraFields } : {}),
      ...(cleanMilestoneDates.length > 0 || isEditMode ? { milestone_dates: cleanMilestoneDates } : {}),
      ...(allowDuplicateAnyway ? { force_create: true } : {}),
    };

    try {
      if (isEditMode && editId) {
        await vehicleService.updateVehicle(editId, payload);
        if (customPhotoFile) {
          await vehicleService.uploadVehiclePhoto(editId, customPhotoFile);
        }
        if (stagedDocs.length > 0) {
          // Upload sequentially to preserve exact file order & version_number without race conditions
          // (vehicleService.uploadDocument already optimizes/compresses each file)
          for (let idx = 0; idx < stagedDocs.length; idx++) {
            const doc = stagedDocs[idx];
            await vehicleService.uploadDocument(editId, {
              doc_type: doc.docType,
              file: doc.file,
            });
          }
        }
        // Refresh detail cache so returning to `/vehicles/${editId}` shows fresh files & photo instantly
        await vehicleService.getVehicle(editId).catch(() => {});
        setSuccessCelebration({
          vehicleName:
            nickname.trim() ||
            [maker.trim(), model.trim()].filter(Boolean).join(" ") ||
            "Your Vehicle",
          plateNumber: registrationNumber.trim().toUpperCase(),
          isEdit: true,
        });
      } else {
        if (stagedDocs.length > 0 || customPhotoFile) {
          const form = new FormData();
          Object.entries(payload).forEach(([k, v]) => {
            if (v === null || v === undefined || v === "") return;
            if (k === "extra_fields" || k === "milestone_dates") {
              form.append(k, JSON.stringify(v));
            } else if (Array.isArray(v)) {
              v.forEach((n) => form.append(`${k}[]`, String(n)));
            } else {
              form.append(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v));
            }
          });
          const compressedInitialFiles = await Promise.all(
            stagedDocs.map((doc) => compressDocumentFile(doc.file))
          );
          stagedDocs.forEach((doc, idx) => {
            form.append("initial_files[]", compressedInitialFiles[idx]);
            form.append("initial_doc_types[]", doc.docType);
          });
          if (customPhotoFile) {
            form.append("custom_photo", customPhotoFile);
          }
          await vehicleService.createVehicle(form);
        } else {
          await vehicleService.createVehicle(payload);
        }
        setSuccessCelebration({
          vehicleName:
            nickname.trim() ||
            [maker.trim(), model.trim()].filter(Boolean).join(" ") ||
            "Your Vehicle",
          plateNumber: registrationNumber.trim().toUpperCase(),
          isEdit: false,
        });
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not save vehicle. Please check your entries.";
      setFormError(msg);
      showToast(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingEdit) {
    return <VehicleFormSkeleton />;
  }

  const plateDisplay = formatPlateLocal(registrationNumber) || "KL 11 AB 1234";
  const displayName =
    nickname.trim() ||
    [maker, model, variant].filter(Boolean).join(" ").trim() ||
    (registrationNumber.trim() ? plateDisplay : "Vehicle Name");

  const nextExpiry = [
    { label: "Insurance", date: insuranceValidUpto },
    { label: "PUC", date: pucValidUpto },
    { label: "RC", date: rcValidUpto },
    ...(isCommercial
      ? [
          { label: "FC", date: fitnessValidUpto },
          { label: "Permit", date: permitValidUpto },
          { label: "Tax", date: taxValidUpto },
        ]
      : []),
  ]
    .filter((d) => Boolean(d.date))
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const reminderChipsLabel =
    reminderDays.length === 0
      ? "Alerts Off"
      : reminderDays
          .slice()
          .sort((a, b) => b - a)
          .map((d) => (d === 0 ? "Due" : d === 180 ? "6m" : `${d}d`))
          .join(", ");

  const thumbGradient = buildVehicleThumbnailGradient(
    vehicleDominantTint,
    Boolean(vehicleImageUrl)
  );

  const rowInputClass =
    "w-full bg-transparent border-0 p-0 text-[14px] sm:text-sm font-bold text-[#4A0D1D] placeholder:font-medium placeholder:text-[#8F5A66]/60 focus:outline-none select-text";

  return (
    <DashboardLayout hideHeader isPopup={true}>
      {/* Desktop Window-Level Top-Right Close Button (Exact mirror of DocumentFormWizard) */}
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
          className="pointer-events-auto w-11 h-11 rounded-[16px] bg-white/90 hover:bg-white text-[#8F5A66] hover:text-[#4A0D1D] shadow-[0_4px_16px_-4px_rgba(74,13,29,0.12)] border border-white/70 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation hover:border-[#F7E5E9]"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) {
            handleAiScanFiles(e.dataTransfer.files);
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
          onChange={(e) => handleAiScanFiles(e.target.files)}
        />
        <input
          ref={customPhotoInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={(e) => handleCustomOwnPhotoSelected(e.target.files)}
        />
        <CameraScannerModal
          isOpen={isCameraScannerOpen}
          onClose={() => setIsCameraScannerOpen(false)}
          onScanPages={async (files) => {
            await handleAiScanFiles(files);
            setIsCameraScannerOpen(false);
          }}
          scanStatus={detectionStatus}
          scanError={scanError}
          theme="amber"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT / MAIN 3-STEP COLUMN */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {/* Top Bar: Mobile Back + Title + Encrypted Badge */}
            <div className="flex items-center justify-between gap-3 pb-0.5 animate-emi-stat-in">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleClosePopup}
                  disabled={isPopupExiting}
                  aria-label="Back to Garage"
                  className="lg:hidden w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/80 shadow-[0_4px_14px_-4px_rgba(74,13,29,0.14)] flex items-center justify-center text-[#4A0D1D] transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
                </button>

                <h1 className="text-[17px] sm:text-lg lg:text-[28px] font-black tracking-tight text-[#4A0D1D] truncate">
                  {isEditMode ? "Edit Vehicle" : "Add Vehicle to Garage"}
                </h1>
              </div>

              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] text-[11px] font-black shadow-2xs shrink-0">
                <Lock className="w-3 h-3" strokeWidth={2} />
                <span>AES-256 Encrypted</span>
              </span>
            </div>

            {/* Persistent Top Vehicle Preview Capsule (Visible across Steps 1, 2, 3) */}
            <div className="bg-white rounded-[20px] border border-[#F7E5E9] p-3 shadow-[0_4px_18px_-4px_rgba(74,13,29,0.08)] flex items-center justify-between gap-3 animate-emi-stat-in">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div
                    style={{
                      background: thumbGradient.background,
                      borderColor: thumbGradient.borderColor,
                    }}
                    className={cn(
                      "w-[100px] h-[68px] lg:w-12 lg:h-12 rounded-[14px] lg:rounded-xl border overflow-hidden flex items-center justify-center p-2 lg:p-1",
                      isCommercial ? "text-[#854D0E]" : "text-[#881337]"
                    )}
                  >
                    {vehicleImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={vehicleImageUrl}
                        alt={displayName}
                        className="max-w-full max-h-full object-contain drop-shadow-xs"
                      />
                    ) : isAutoFetchingPhoto ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#881337]" />
                    ) : (
                      <ClassGlyph cls={vehicleClass} className="w-6.5 h-6.5 lg:w-5.5 lg:h-5.5" />
                    )}
                  </div>

                  {/* Mobile-only overhanging corner Camera button — opens AI Vehicle Photo Cutout modal */}
                  {(Boolean(vehicleImageUrl) || isEditMode) && (
                    <button
                      type="button"
                      disabled={isBusyMedia}
                      onClick={() => setIsPhotoPickerOpen(true)}
                      title="Change vehicle photo (AI Cutout & Gradient)"
                      aria-label="Change vehicle photo"
                      className="lg:hidden absolute -top-1.5 -right-1.5 w-6.5 h-6.5 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] shadow-[0_3px_10px_-2px_rgba(74,13,29,0.28)] flex items-center justify-center cursor-pointer active:scale-95 transition-transform disabled:opacity-50"
                    >
                      {isUploadingCustomPhoto ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Camera className="w-3.5 h-3.5 stroke-[2]" />
                      )}
                    </button>
                  )}
                </div>

                <div className="min-w-0">
                  <p
                    className={cn(
                      "text-[13.5px] sm:text-sm font-black truncate",
                      displayName === "Vehicle Name" ? "text-[#8F5A66]" : "text-[#4A0D1D]"
                    )}
                  >
                    {displayName}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="text-xs font-bold tracking-wider font-mono text-[#6B0F2B] truncate">
                      {registrationNumber.trim() ? plateDisplay : "XX 00 XX 0000"}
                    </span>
                    {hasSelectedVehicleClass && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border text-[9.5px] font-extrabold shrink-0",
                          isCommercial
                            ? "bg-amber-50 border-amber-200 text-amber-800"
                            : "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]"
                        )}
                      >
                        {isCommercial ? "Yellow Board" : classMeta.shortLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 3-Step Continuous Progress Track (Exact mirror of DocumentFormWizard) */}
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#881337]">
                  Step {currentStep} of 3: {currentStepTitle}
                </span>
              </div>

              <div className="w-full h-1.5 bg-[#F5D5DC]/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#9F1239] to-[#6B0F2B] rounded-full transition-all duration-500 ease-out"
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
                      disabled={isBusyMedia}
                      onClick={() => {
                        if (isBusyMedia) return;
                        if (step.id <= currentStep) {
                          setCurrentStep(step.id);
                          return;
                        }
                        if (!validateStep(1)) {
                          setCurrentStep(1);
                          return;
                        }
                        setCurrentStep(step.id);
                      }}
                      className={cn(
                        "text-[11px] truncate transition-colors cursor-pointer py-0.5 disabled:opacity-50 disabled:cursor-not-allowed",
                        step.id === 1
                          ? "text-left"
                          : step.id === 2
                          ? "text-center sm:text-left"
                          : "text-right sm:text-left",
                        activeOrDone
                          ? "font-bold text-[#881337]"
                          : "font-medium text-[#8F5A66]/70 hover:text-[#6B0F2B]"
                      )}
                    >
                      {step.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Status / Detection Banners */}
            {!scanError && isScanning && !(isAutoFetchingPhoto || isUploadingCustomPhoto) ? (
              <AiScanProgressBar
                theme="maroon"
                label={detectionStatus || "Analyzing vehicle documents with AI Vision..."}
              />
            ) : (isFetchingLink || isAutoFetchingPhoto || isUploadingCustomPhoto || detectionStatus || scanError) ? (() => {
              const showPhotoProgress =
                !scanError &&
                (isAutoFetchingPhoto || isUploadingCustomPhoto) &&
                typeof autoPhotoProgress === "number";
              const clampedPct = showPhotoProgress
                ? Math.max(0, Math.min(100, Math.round(autoPhotoProgress)))
                : 0;

              return (
                <div
                  className={cn(
                    "rounded-2xl border px-3.5 py-2.5 text-xs space-y-2",
                    scanError
                      ? "bg-rose-50 border-rose-200 text-rose-700 font-semibold"
                      : "bg-[#FCEEF1] border-[#F7E5E9] text-[#6B0F2B] font-bold"
                  )}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      {scanError ? (
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      ) : isFetchingLink || isAutoFetchingPhoto || isUploadingCustomPhoto ? (
                        <Loader2 className="w-4 h-4 text-[#881337] animate-spin shrink-0" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-[#881337] shrink-0" />
                      )}
                      <span className="truncate">
                        {scanError || (isAutoFetchingPhoto || isUploadingCustomPhoto ? autoPhotoStatus : detectionStatus)}
                      </span>
                    </div>
                    {showPhotoProgress && (
                      <span className="text-[11px] font-black tabular-nums text-[#881337] shrink-0">
                        {clampedPct}%
                      </span>
                    )}
                    {scanError && (
                      <button
                        type="button"
                        onClick={() => setScanError(null)}
                        className="p-0.5 text-rose-400 hover:text-rose-700 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {showPhotoProgress && (
                    <AiScanProgressBar inline theme="maroon" label="" percent={clampedPct} />
                  )}
                </div>
              );
            })() : null}

            {/* Duplicate Vehicle Guard Banner (Exact EMI / Documents Standard) */}
            {duplicateVehicleMatch && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs sm:text-sm font-black text-amber-950">
                        Duplicate Vehicle Already Tracked
                      </p>
                      <p className="text-[11px] sm:text-xs text-amber-800 mt-0.5">
                        Matches existing{" "}
                        <strong>
                          {duplicateVehicleMatch.existing_vehicle.nickname ||
                            [
                              duplicateVehicleMatch.existing_vehicle.maker,
                              duplicateVehicleMatch.existing_vehicle.model,
                            ]
                              .filter(Boolean)
                              .join(" ") ||
                            duplicateVehicleMatch.existing_vehicle.formatted_plate}
                        </strong>{" "}
                        ({duplicateVehicleMatch.existing_vehicle.formatted_plate})
                        {duplicateVehicleMatch.existing_vehicle.owner_name
                          ? ` • ${duplicateVehicleMatch.existing_vehicle.owner_name}`
                          : ""}
                        {duplicateVehicleMatch.existing_vehicle.rto_office
                          ? ` • ${duplicateVehicleMatch.existing_vehicle.rto_office}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/vehicles/${duplicateVehicleMatch.existing_vehicle.id}`}
                    className="shrink-0 inline-flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    Open Existing Vehicle &rarr;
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
                  Create a separate duplicate vehicle anyway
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
              {/* ==================== STEP 1: DOCUMENT UPLOAD (Exact mirror of Add New Document) ==================== */}
              {currentStep === 1 && (
                <div className="space-y-4 animate-emi-loan-in">
                  {/* 3 Action Tiles: Camera | Images/PDF | Add from a link */}
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                      <button
                        type="button"
                        disabled={isBusyMedia}
                        onClick={() => {
                          setIsLinkDrawerOpen(false);
                          setLinkFetchError(null);
                          setScanError(null);
                          setIsCameraScannerOpen(true);
                        }}
                        className="rounded-2xl border border-[#F7E5E9] bg-gradient-to-b from-[#FFFDFD] via-[#FCEEF1] to-[#F7DCE2] hover:to-[#F2CBD5] shadow-[0_4px_14px_-4px_rgba(136,19,55,0.14)] py-5 px-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
                      >
                        <Camera className="w-6 h-6 text-[#881337] stroke-[1.9]" />
                        <span className="text-[12px] sm:text-xs font-black text-[#4A0D1D] text-center leading-tight">
                          Camera
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusyMedia}
                        onClick={() => {
                          setIsLinkDrawerOpen(false);
                          setLinkFetchError(null);
                          fileInputRef.current?.click();
                        }}
                        className="rounded-2xl border border-[#F7E5E9] bg-gradient-to-b from-[#FFFDFD] via-[#FCEEF1] to-[#F7DCE2] hover:to-[#F2CBD5] shadow-[0_4px_14px_-4px_rgba(136,19,55,0.14)] py-5 px-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
                      >
                        <Upload className="w-6 h-6 text-[#881337] stroke-[1.9]" />
                        <span className="text-[12px] sm:text-xs font-black text-[#4A0D1D] text-center leading-tight">
                          Images/PDF
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusyMedia}
                        onClick={() => {
                          setLinkFetchError(null);
                          setIsLinkDrawerOpen((prev) => !prev);
                        }}
                        className={cn(
                          "rounded-2xl border bg-gradient-to-b from-[#FFFDFD] via-[#FCEEF1] to-[#F7DCE2] hover:to-[#F2CBD5] shadow-[0_4px_14px_-4px_rgba(136,19,55,0.14)] py-5 px-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation",
                          isLinkDrawerOpen
                            ? "border-[#881337] ring-2 ring-[#881337]/20"
                            : "border-[#F7E5E9]"
                        )}
                      >
                        <Link2 className="w-6 h-6 text-[#881337] stroke-[1.9]" />
                        <span className="text-[12px] sm:text-xs font-black text-[#4A0D1D] text-center leading-tight">
                          Add from a link
                        </span>
                      </button>
                    </div>

                  {/* Inline Add from a Link Drawer (Exact mirror of DocumentFormWizard) */}
                  {isLinkDrawerOpen && (
                    <div className="bg-white rounded-[20px] border border-[#F7E5E9] p-4 shadow-[0_4px_20px_-6px_rgba(74,13,29,0.08)] space-y-3 animate-in fade-in duration-150">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center">
                            <Link2 className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-black text-[#4A0D1D]">
                            Import RC / Vehicle Document from URL
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsLinkDrawerOpen(false)}
                          className="p-1 rounded-lg hover:bg-[#FCEEF1] text-[#8F5A66] cursor-pointer"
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
                          className="w-full sm:flex-1 h-10 min-h-[40px] px-3.5 rounded-xl border border-[#F7E5E9] bg-[#FDF6F7] text-[13px] sm:text-xs font-semibold text-[#4A0D1D] placeholder:text-[#8F5A66]/60 focus:outline-none focus:bg-white focus:border-[#881337] focus:ring-2 focus:ring-[#881337]/15 transition-all select-text"
                        />
                        <button
                          type="button"
                          disabled={isBusyMedia}
                          onClick={handleImportFromLink}
                          className="h-10 px-4 rounded-xl btn-gradient-maroon text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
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

                      <p className="text-[11px] text-[#8F5A66] font-medium leading-snug">
                        Works with direct JPG/PNG/WEBP/PDF links, Google Drive or Dropbox share links, and public document URLs.
                      </p>

                      {linkFetchError && (
                        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-rose-700 font-semibold">
                          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                          <span>{linkFetchError}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Manual Entry via Authentic Interactive Indian HSRP Number Plate */}
                  {stagedDocs.length === 0 && existingDocs.length === 0 && (
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center gap-3 px-1">
                        <div className="h-px flex-1 bg-[#F7E5E9]" />
                        <span className="text-[10.5px] font-black uppercase tracking-[0.14em] text-[#8F5A66]">
                          Or enter plate manually
                        </span>
                        <div className="h-px flex-1 bg-[#F7E5E9]" />
                      </div>

                      <div className="flex flex-col items-center gap-2">
                        <div
                          className={cn(
                            "group relative flex items-center w-full max-w-[360px] h-13 rounded-[10px] border-2 overflow-hidden shadow-[0_6px_20px_-8px_rgba(74,13,29,0.22)] transition-all focus-within:ring-4",
                            isCommercial
                              ? "bg-[#FACC15] border-[#CA8A04] focus-within:ring-amber-400/30"
                              : "bg-white border-[#E5BCC8] focus-within:border-[#881337] focus-within:ring-[#881337]/15",
                            isBusyMedia && "opacity-60"
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className="h-full w-9 bg-[#1D4ED8] text-white flex flex-col items-center justify-center font-sans text-[9px] font-black leading-tight tracking-tight shrink-0 select-none"
                          >
                            <span>IN</span>
                            <span>D</span>
                          </span>

                          <input
                            id="veh-step1-hsrp-plate"
                            type="text"
                            inputMode="text"
                            autoComplete="off"
                            spellCheck={false}
                            maxLength={16}
                            disabled={isBusyMedia}
                            value={registrationNumber}
                            onChange={(e) => {
                              setRegistrationNumber(e.target.value.toUpperCase());
                              setFormError(null);
                            }}
                            placeholder="KL 11 AB 1234"
                            aria-label="Vehicle Registration Number"
                            className={cn(
                              "flex-1 h-full bg-transparent border-0 px-3 sm:px-4 text-center font-mono text-[19px] sm:text-[21px] font-black uppercase tracking-[0.14em] focus:outline-none select-text disabled:cursor-not-allowed",
                              isCommercial
                                ? "text-[#1C1917] placeholder:text-[#1C1917]/35"
                                : "text-[#4A0D1D] placeholder:text-[#8F5A66]/40"
                            )}
                          />

                          {registrationNumber && !isBusyMedia && (
                            <button
                              type="button"
                              onClick={() => {
                                setRegistrationNumber("");
                                setFormError(null);
                              }}
                              aria-label="Clear registration number"
                              className={cn(
                                "w-7 h-7 mr-2 rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0",
                                isCommercial
                                  ? "text-[#1C1917]/60 hover:bg-amber-300/70 hover:text-[#1C1917]"
                                  : "text-[#8F5A66] hover:bg-[#FCEEF1] hover:text-[#4A0D1D]"
                              )}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Non-Blocking Compliance Checklist Strip — shown when any document is attached */}
                  {(stagedDocs.length > 0 || existingDocs.length > 0 || autoMatchedCount > 0) && !isScanning && (
                    <div className="rounded-[20px] border border-[#F7E5E9] bg-white/90 p-3.5 shadow-[0_4px_16px_-6px_rgba(74,13,29,0.08)] space-y-2.5 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <ShieldCheck className="w-4 h-4 text-[#881337] shrink-0" strokeWidth={2} />
                          <span className="text-xs font-black text-[#4A0D1D] truncate">
                            {isCommercial
                              ? "Commercial Mandatory Papers"
                              : "Mandatory Vehicle Papers"}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-black border tabular-nums shrink-0",
                            missingStagedMandatory.length === 0
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          )}
                        >
                          {classMeta.mandatoryDocs.length - missingStagedMandatory.length}/
                          {classMeta.mandatoryDocs.length} Attached
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {classMeta.mandatoryDocs.map((docType) => {
                          const isAttached = attachedDocTypesSet.has(docType);
                          const label = VEHICLE_DOC_META[docType].shortLabel;
                          return (
                            <span
                              key={docType}
                              className={cn(
                                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border",
                                isAttached
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  : "bg-[#FDF6F7] text-[#8F5A66] border-[#F7E5E9]"
                              )}
                            >
                              {isAttached ? (
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                              ) : (
                                <span className="w-2 h-2 rounded-full border border-[#DEB8C1] shrink-0" />
                              )}
                              <span>{label}</span>
                            </span>
                          );
                        })}
                      </div>

                      <p className="text-[10.5px] font-medium text-[#8F5A66] leading-snug">
                        Use Camera, Images/PDF, or Add from a link above to add more papers — our AI auto-detects each document type.
                      </p>
                    </div>
                  )}

                  {/* Uploaded Files Grid (Saved existing docs in edit mode + newly staged docs) */}
                  {(existingDocs.length > 0 || stagedDocs.length > 0) && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs px-0.5">
                        <span className="font-black text-[#4A0D1D]">
                          Uploaded Files ({existingDocs.length + stagedDocs.length})
                        </span>
                        {isEditMode && stagedDocs.length > 0 && (
                          <span className="text-[11px] font-bold text-[#881337]">
                            {stagedDocs.length} new to save
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {existingDocs.map((doc) => {
                          const docMeta = VEHICLE_DOC_META[doc.doc_type];
                          const isDeletingThis = deletingExistingDocId === doc.id;
                          return (
                            <div
                              key={`existing-${doc.id}`}
                              className="rounded-[18px] border border-[#F7E5E9] bg-white p-2.5 flex items-center gap-3 shadow-2xs"
                            >
                              <ExistingVehicleDocThumb vehicleId={editId} doc={doc} />

                              <div className="min-w-0 flex-1 space-y-0.5">
                                <p className="text-xs font-black text-[#4A0D1D] truncate">
                                  {doc.title || doc.original_filename || docMeta?.label || doc.doc_type.toUpperCase()}
                                </p>
                                <p className="text-[11px] font-medium text-[#8F5A66]">
                                  {doc.file_size_bytes ? formatFileSize(doc.file_size_bytes) : "Encrypted"}
                                </p>
                                <div className="pt-0.5 flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10.5px] font-bold bg-[#FDF6F7] border border-[#F7E5E9] rounded-lg px-2 py-0.5 text-[#6B0F2B]">
                                    {docMeta?.shortLabel || doc.doc_type.toUpperCase()}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-50 border border-emerald-200 rounded-lg px-1.5 py-0.5 text-emerald-700">
                                    <CheckCircle2 className="w-2.5 h-2.5" />
                                    Saved
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={isDeletingThis || isBusyMedia || !editId}
                                onClick={() => {
                                  if (!editId) return;
                                  setDeleteExistingDocTarget(doc);
                                }}
                                className="w-8 h-8 rounded-full hover:bg-rose-50 text-[#8F5A66] hover:text-rose-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                aria-label="Delete saved document"
                                title="Remove document"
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

                        {stagedDocs.map((doc) => {
                          const isPdf = isPdfDocumentFile(doc.file);
                          return (
                            <div
                              key={doc.id}
                              className="rounded-[18px] border border-[#F7E5E9] bg-white p-2.5 flex items-center gap-3 shadow-2xs"
                            >
                              <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#F7E5E9] bg-[#FDF6F7] shrink-0 flex items-center justify-center relative">
                                {doc.previewUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={doc.previewUrl}
                                    alt={doc.file.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <FileText className="w-6 h-6 text-[#881337]" />
                                )}
                                {isPdf && (
                                  <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#4A0D1D]/85 text-white text-[8px] font-black leading-tight">
                                    PDF{(doc.pageCount ?? 1) > 1 ? ` ${doc.pageCount}p` : ""}
                                  </span>
                                )}
                              </div>

                              <div className="min-w-0 flex-1 space-y-0.5">
                                <p className="text-xs font-black text-[#4A0D1D] truncate">
                                  {doc.file.name}
                                </p>
                                <p className="text-[11px] font-medium text-[#8F5A66]">
                                  {formatFileSize(doc.file.size)}
                                </p>
                                <div className="pt-0.5">
                                  <VehicleDocTypeDropdown
                                    value={doc.docType}
                                    disabled={isBusyMedia}
                                    onChange={(nextType) =>
                                      handleUpdateStagedDocType(doc.id, nextType)
                                    }
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={isBusyMedia}
                                onClick={() => handleRemoveStagedDoc(doc.id)}
                                className="w-8 h-8 rounded-full hover:bg-rose-50 text-[#8F5A66] hover:text-rose-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                aria-label="Remove file"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ==================== STEP 2: VEHICLE DETAILS ==================== */}
              {currentStep === 2 && (
                <div className="space-y-3 animate-emi-loan-in">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-black text-[#4A0D1D]">Vehicle Details</h2>
                    {autoMatchedCount > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] text-[10.5px] font-extrabold">
                        {autoMatchedCount} Auto-filled
                      </span>
                    )}
                  </div>

                  <div className="bg-white rounded-[20px] border border-[#F7E5E9] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)] divide-y divide-[#FCEEF1]">
                    {/* Row 1: Vehicle Class Selector (Private vs Commercial Yellow Board) */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setIsClassMenuOpen((prev) => !prev)}
                        className="w-full min-h-[54px] px-4 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#FDF6F7] transition-colors rounded-t-[20px]"
                      >
                        <div className="min-w-0">
                          <span className="text-[10.5px] font-bold text-[#8F5A66] block leading-none mb-1">
                            Vehicle Class <span className="text-rose-500">*</span>
                          </span>
                          <div className="flex items-center gap-2 min-w-0">
                            <ClassGlyph cls={vehicleClass} className="w-4 h-4 text-[#881337] shrink-0" />
                            <span className="text-sm font-black text-[#4A0D1D] truncate">
                              {classMeta.label}
                            </span>
                            <span
                              className={cn(
                                "px-1.5 py-0.5 rounded text-[9.5px] font-black uppercase",
                                isCommercial
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-[#FCEEF1] text-[#881337]"
                              )}
                            >
                              {isCommercial ? "Yellow Board" : "White Board"}
                            </span>
                          </div>
                        </div>
                        <ChevronDown
                          className={cn(
                            "w-4 h-4 text-[#8F5A66] transition-transform shrink-0",
                            isClassMenuOpen && "rotate-180 text-[#881337]"
                          )}
                        />
                      </button>

                      {isClassMenuOpen && (
                        <div className="p-2.5 border-t border-[#FCEEF1] bg-[#FDF6F7] flex flex-wrap gap-1.5 animate-in fade-in duration-150">
                          {VEHICLE_CLASSES.map((cls) => {
                            const meta = VEHICLE_CLASS_META[cls];
                            const selected = vehicleClass === cls;
                            return (
                              <button
                                key={cls}
                                type="button"
                                onClick={() => {
                                  setVehicleClass(cls);
                                  setHasSelectedVehicleClass(true);
                                  setIsClassMenuOpen(false);
                                }}
                                className={cn(
                                  "px-3 py-1.5 rounded-xl text-xs border inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                                  selected
                                    ? "bg-[#881337] text-white border-[#881337] font-bold shadow-2xs"
                                    : "bg-white border-[#F7E5E9] text-[#6B0F2B] font-semibold hover:bg-[#FCEEF1]"
                                )}
                              >
                                <ClassGlyph cls={cls} className="w-3.5 h-3.5" />
                                <span>{meta.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Core Rows */}
                    {[
                      { id: "plate", label: "Registration Number *", value: registrationNumber, setter: (v: string) => { setRegistrationNumber(v.toUpperCase()); setFormError(null); }, placeholder: "e.g. KL 11 AB 1234", mono: true },
                      { id: "maker", label: "Maker / Brand", value: maker, setter: setMaker, placeholder: "e.g. Maruti Suzuki, Toyota, Hyundai" },
                      { id: "model", label: "Model", value: model, setter: setModel, placeholder: "e.g. Innova Crysta, Swift" },
                      { id: "variant", label: "Variant", value: variant, setter: setVariant, placeholder: "e.g. ZDI AMT, VX 7-Str, 36 T TIP" },
                      { id: "owner", label: "Registered Owner", value: ownerName, setter: setOwnerName, placeholder: "Owner name on RC" },
                      { id: "rto", label: "RTO Office", value: rtoOffice, setter: setRtoOffice, placeholder: "e.g. Kozhikode (KL-11)" },
                    ].map((row) => (
                      <div key={row.id} className="px-4 py-2 min-h-[54px] flex items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <label htmlFor={`veh-${row.id}`} className="text-[10.5px] font-bold text-[#8F5A66] block leading-none mb-1">
                            {row.label}
                          </label>
                          <input
                            id={`veh-${row.id}`}
                            type="text"
                            value={row.value}
                            onChange={(e) => row.setter(e.target.value)}
                            placeholder={row.placeholder}
                            className={cn(rowInputClass, row.mono && "font-mono uppercase tracking-wider")}
                          />
                        </div>
                        <RefreshCw className="w-3.5 h-3.5 text-[#8F5A66]/45 shrink-0" />
                      </div>
                    ))}

                    {/* Fuel Type Accordion Row */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setIsFuelMenuOpen((prev) => !prev)}
                        className="w-full min-h-[54px] px-4 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#FDF6F7]"
                      >
                        <div className="min-w-0">
                          <span className="text-[10.5px] font-bold text-[#8F5A66] block leading-none mb-1">
                            Fuel Type
                          </span>
                          <span className={cn("text-sm font-bold", fuelType ? "text-[#4A0D1D]" : "text-[#8F5A66]/60")}>
                            {fuelType || "Select fuel type"}
                          </span>
                        </div>
                        <ChevronDown
                          className={cn(
                            "w-4 h-4 text-[#8F5A66] transition-transform shrink-0",
                            isFuelMenuOpen && "rotate-180 text-[#881337]"
                          )}
                        />
                      </button>

                      {isFuelMenuOpen && (
                        <div className="p-2.5 border-t border-[#FCEEF1] bg-[#FDF6F7] flex flex-wrap gap-1.5">
                          {FUEL_TYPES.map((f) => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => {
                                setFuelType(f);
                                setIsFuelMenuOpen(false);
                              }}
                              className={cn(
                                "px-3 py-1.5 rounded-xl text-xs border cursor-pointer",
                                fuelType === f
                                  ? "bg-[#881337] text-white border-[#881337] font-bold"
                                  : "bg-white border-[#F7E5E9] text-[#6B0F2B] font-semibold hover:bg-[#FCEEF1]"
                              )}
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Extra Specs: show ALL filled/auto-detected fields directly; collapse only missing ones */}
                    {(() => {
                      const extraSpecRows = [
                        { id: "color", label: "Color", value: color, setter: setColor, placeholder: "e.g. Pearl White", type: "text" },
                        { id: "year", label: "Manufacture Year", value: manufactureYear, setter: setManufactureYear, placeholder: "2023", type: "number" },
                        { id: "chassis", label: "Chassis # (AES-256 Encrypted)", value: chassisNumber, setter: (v: string) => setChassisNumber(v.toUpperCase()), placeholder: "Encrypted inside vault", type: "text", mono: true },
                        { id: "engine", label: "Engine # (AES-256 Encrypted)", value: engineNumber, setter: (v: string) => setEngineNumber(v.toUpperCase()), placeholder: "Encrypted inside vault", type: "text", mono: true },
                        { id: "financier", label: "Financier / Hypothecation", value: financierName, setter: setFinancierName, placeholder: "e.g. HDFC Bank Ltd", type: "text" },
                        { id: "odo", label: "Odometer (km)", value: odometerKm, setter: setOdometerKm, placeholder: "e.g. 42500", type: "number" },
                      ];
                      const visibleRows = showOptionalSpecs
                        ? extraSpecRows
                        : extraSpecRows.filter((row) => String(row.value).trim() !== "");

                      return visibleRows.map((row) => (
                        <div key={row.id} className="px-4 py-2 min-h-[54px] flex items-center">
                          <div className="flex-1 min-w-0">
                            <label htmlFor={`veh-${row.id}`} className="text-[10.5px] font-bold text-[#8F5A66] block leading-none mb-1">
                              {row.label}
                            </label>
                            <input
                              id={`veh-${row.id}`}
                              type={row.type}
                              value={row.value}
                              onChange={(e) => row.setter(e.target.value)}
                              placeholder={row.placeholder}
                              className={cn(rowInputClass, row.mono && "font-mono")}
                            />
                          </div>
                        </div>
                      ));
                    })()}

                    {/* User-added Custom Fields (Seamless 2-row grouped cards matching Extra Milestone Dates) */}
                    {extraFields.length > 0 && (
                      <div className="px-4 py-3 space-y-2.5">
                        {extraFields.map((extra, idx) => (
                          <div
                            key={extra.id}
                            className="rounded-2xl border border-[#F7E5E9] bg-[#FDF6F7]/55 divide-y divide-[#F7E5E9] transition-colors focus-within:border-[#E5A4B4]"
                          >
                            {/* Row 1: Borderless Field Name + Framed Trash Action */}
                            <div className="px-3.5 py-2 flex items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <span className="text-[10px] font-bold text-[#8F5A66] block leading-none mb-1">
                                  Field Name
                                </span>
                                <input
                                  type="text"
                                  value={extra.label}
                                  onChange={(e) => {
                                    const nextLabel = e.target.value;
                                    setExtraFields((prev) =>
                                      prev.map((f, i) => (i === idx ? { ...f, label: nextLabel } : f))
                                    );
                                  }}
                                  placeholder="e.g. Body Type, Seat Cap."
                                  className="w-full bg-transparent border-0 p-0 text-[13px] font-bold text-[#4A0D1D] placeholder:font-medium placeholder:text-[#8F5A66]/55 focus:outline-none select-text"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setExtraFields((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="h-8 w-8 rounded-xl bg-white/90 hover:bg-rose-50 border border-[#F7E5E9] hover:border-rose-200 text-[#8F5A66] hover:text-rose-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                                aria-label="Remove custom field"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Row 2: Borderless Field Value */}
                            <div className="px-3.5 py-2">
                              <span className="text-[10px] font-bold text-[#8F5A66] block leading-none mb-1">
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
                                placeholder="e.g. Hatchback, 5 Seater"
                                className="w-full bg-transparent border-0 p-0 text-[13px] font-bold text-[#4A0D1D] placeholder:font-medium placeholder:text-[#8F5A66]/55 focus:outline-none select-text"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Footer: Toggle Empty Optional Fields & Add Custom Field */}
                    {(() => {
                      const emptyCount = [
                        color,
                        manufactureYear,
                        chassisNumber,
                        engineNumber,
                        financierName,
                        odometerKm,
                      ].filter((val) => String(val).trim() === "").length;

                      return (
                        <div className="px-4 py-3 bg-[#FDF6F7]/45 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                          <span className="text-[11px] font-semibold text-[#8F5A66]">
                            {emptyCount > 0 && !showOptionalSpecs
                              ? `${emptyCount} empty optional ${emptyCount === 1 ? "field" : "fields"} hidden`
                              : "Need another detail from this certificate?"}
                          </span>
                          <div className="flex items-center gap-2">
                            {emptyCount > 0 && (
                              <button
                                type="button"
                                onClick={() => setShowOptionalSpecs((prev) => !prev)}
                                className="h-8 px-3 rounded-xl bg-white hover:bg-[#FCEEF1]/60 border border-[#ECCBD4] text-[#6B0F2B] text-xs font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-colors"
                              >
                                <span>
                                  {showOptionalSpecs ? "Hide empty" : `Show ${emptyCount} more`}
                                </span>
                                <ChevronDown
                                  className={cn(
                                    "w-3 h-3 transition-transform",
                                    showOptionalSpecs && "rotate-180"
                                  )}
                                />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setExtraFields((prev) => [
                                  ...prev,
                                  {
                                    id: `ef-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                    label: "",
                                    value: "",
                                  },
                                ])
                              }
                              className="h-8 px-3 rounded-xl bg-[#FCEEF1] hover:bg-[#F7DCE2] border border-[#ECCBD4] text-[#881337] text-xs font-black inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-colors"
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

              {/* ==================== STEP 3: DATES & ALERTS ==================== */}
              {currentStep === 3 && (
                <div className="space-y-4 animate-emi-loan-in">
                  {/* Card 1: Statutory & Renewal Dates */}
                  <div className="space-y-2">
                    <h2 className="text-[15px] font-black text-[#4A0D1D]">
                      Renewal &amp; Validity Dates
                    </h2>
                    <div className="bg-white rounded-[20px] border border-[#F7E5E9] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)] divide-y divide-[#FCEEF1]">
                      {[
                        { id: "ins-exp", label: "Insurance Valid Upto", value: insuranceValidUpto, setter: setInsuranceValidUpto, type: "date" },
                        { id: "ins-prov", label: "Insurance Provider", value: insuranceProvider, setter: setInsuranceProvider, type: "text", placeholder: "e.g. HDFC Ergo, New India" },
                        { id: "ins-pol", label: "Policy Number", value: insurancePolicyNumber, setter: setInsurancePolicyNumber, type: "text", placeholder: "Policy #" },
                        { id: "puc", label: "PUC Valid Upto", value: pucValidUpto, setter: setPucValidUpto, type: "date" },
                        { id: "rc-exp", label: "RC Valid Upto", value: rcValidUpto, setter: setRcValidUpto, type: "date" },
                        { id: "reg-date", label: "Registration Date", value: registrationDate, setter: setRegistrationDate, type: "date" },
                      ].map((row) =>
                        row.type === "date" ? (
                          <div key={row.id}>
                            <CustomDatePicker
                              variant="grouped"
                              theme="maroon"
                              label={row.label}
                              value={row.value}
                              onChange={row.setter}
                              placeholder="Select date"
                            />
                          </div>
                        ) : (
                          <div key={row.id} className="px-4 py-2 min-h-[54px] flex items-center">
                            <div className="flex-1 min-w-0">
                              <label htmlFor={`veh-${row.id}`} className="text-[10.5px] font-bold text-[#8F5A66] block leading-none mb-1">
                                {row.label}
                              </label>
                              <input
                                id={`veh-${row.id}`}
                                type={row.type}
                                value={row.value}
                                onChange={(e) => row.setter(e.target.value)}
                                placeholder={row.placeholder}
                                className={rowInputClass}
                              />
                            </div>
                          </div>
                        )
                      )}

                      {isCommercial && (
                        <>
                          <div className="px-4 py-2 bg-[#FEF9C3]/65 text-[11px] font-black text-amber-900 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                            <span>Commercial Yellow Board Mandatory Dates</span>
                          </div>
                          {[
                            { id: "fc", label: "Fitness (FC) Valid Upto", value: fitnessValidUpto, setter: setFitnessValidUpto, type: "date" },
                            { id: "permit-exp", label: "Permit Valid Upto", value: permitValidUpto, setter: setPermitValidUpto, type: "date" },
                            { id: "permit-type", label: "Permit Type", value: permitType, setter: setPermitType, type: "text", placeholder: "State / All-India Tourist" },
                            { id: "tax", label: "Road Tax Valid Upto", value: taxValidUpto, setter: setTaxValidUpto, type: "date" },
                          ].map((row) =>
                            row.type === "date" ? (
                              <div key={row.id} className="bg-[#FEFCE8]/40">
                                <CustomDatePicker
                                  variant="grouped"
                                  theme="maroon"
                                  label={row.label}
                                  value={row.value}
                                  onChange={row.setter}
                                  placeholder="Select date"
                                />
                              </div>
                            ) : (
                              <div key={row.id} className="px-4 py-2 min-h-[54px] flex items-center bg-[#FEFCE8]/40">
                                <div className="flex-1 min-w-0">
                                  <label htmlFor={`veh-${row.id}`} className="text-[10.5px] font-bold text-amber-900/75 block leading-none mb-1">
                                    {row.label}
                                  </label>
                                  <input
                                    id={`veh-${row.id}`}
                                    type={row.type}
                                    value={row.value}
                                    onChange={(e) => row.setter(e.target.value)}
                                    placeholder={row.placeholder}
                                    className={rowInputClass}
                                  />
                                </div>
                              </div>
                            )
                          )}
                        </>
                      )}

                      {/* Extra Milestone Dates (Optional) — exact DocumentFormWizard style */}
                      <div className="px-4 py-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] sm:text-sm font-medium text-[#6B0F2B]">
                            Extra Milestone Dates (Optional)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCustomDates((prev) => [
                                ...prev,
                                {
                                  id: `md-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                  label: "",
                                  date: "",
                                },
                              ])
                            }
                            className="h-8 px-3 rounded-xl bg-[#FCEEF1] hover:bg-[#F7DCE2] border border-[#ECCBD4] text-[#881337] text-xs font-black inline-flex items-center gap-1 cursor-pointer active:scale-95 shrink-0 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Add Date</span>
                          </button>
                        </div>

                        {customDates.map((cd, idx) => (
                          <div
                            key={cd.id}
                            className="rounded-2xl border border-[#F7E5E9] bg-[#FDF6F7]/55 divide-y divide-[#F7E5E9] transition-colors focus-within:border-[#E5A4B4]"
                          >
                            {/* Row 1: Borderless Milestone Label + Trash Action */}
                            <div className="px-3.5 py-2 flex items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <span className="text-[10px] font-bold text-[#8F5A66] block leading-none mb-1">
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
                                  placeholder="e.g. Next Service Due, Oil Change"
                                  className="w-full bg-transparent border-0 p-0 text-[13px] font-bold text-[#4A0D1D] placeholder:font-medium placeholder:text-[#8F5A66]/55 focus:outline-none select-text"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomDates((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="h-8 w-8 rounded-xl bg-white/90 hover:bg-rose-50 border border-[#F7E5E9] hover:border-rose-200 text-[#8F5A66] hover:text-rose-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                                aria-label="Remove milestone date"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Row 2: Seamless Grouped Date Picker */}
                            <CustomDatePicker
                              variant="grouped"
                              theme="maroon"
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

                  {/* Card 2: Garage Share With (Exact match to EMI's "Loan Share With" — Notes removed) */}
                  <div className="space-y-2">
                    <h2 className="text-[15px] font-black text-[#4A0D1D]">
                      Garage Share With
                    </h2>
                    <div className="bg-white rounded-[20px] border border-[#F7E5E9] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setIsShareMenuOpen((prev) => !prev)}
                        className="w-full min-h-[52px] px-4 py-2 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FDF6F7] transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="text-[13px] font-extrabold text-[#4A0D1D] truncate block leading-tight">
                            {ownershipType === "family_shared" && selectedFamily
                              ? selectedFamily.name
                              : "Personal Vault"}
                          </span>
                          <span className="text-[10.5px] font-medium text-[#8F5A66] block mt-0.5 truncate">
                            {ownershipType === "family_shared" && selectedFamily
                              ? `Garage Group • ${selectedFamily.members_count || 1} ${(selectedFamily.members_count || 1) === 1 ? "member" : "members"}`
                              : "Private • Only you"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {ownershipType === "family_shared" && selectedFamily ? (
                            <MemberAvatarStack
                              members={selectedFamily.members_preview}
                              count={selectedFamily.members_count}
                              type="family"
                              size="sm"
                              theme="maroon"
                            />
                          ) : (
                            <MemberAvatarStack type="personal" size="sm" theme="maroon" />
                          )}
                          <ChevronDown
                            className={cn(
                              "w-4 h-4 text-[#8F5A66] transition-transform shrink-0",
                              isShareMenuOpen && "rotate-180 text-[#881337]"
                            )}
                          />
                        </div>
                      </button>

                      {isShareMenuOpen && (
                        <div className="px-2.5 pb-2.5 pt-1.5 border-t border-[#FCEEF1] bg-white space-y-1 animate-in fade-in duration-150">
                          {/* Personal Vault Option */}
                          {(() => {
                            const isPersonalSelected = ownershipType === "personal";
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  setOwnershipType("personal");
                                  setFamilyId(null);
                                  setIsShareMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer transition-colors border",
                                  isPersonalSelected
                                    ? "bg-[#FCEEF1]/75 border-[#881337]/30"
                                    : "bg-transparent border-transparent hover:bg-[#FDF6F7]"
                                )}
                              >
                                <div className="min-w-0">
                                  <span className="text-[12.5px] font-extrabold text-[#4A0D1D] block leading-tight">
                                    Personal Vault
                                  </span>
                                  <span className="text-[10.2px] font-medium text-[#8F5A66] block mt-0.5">
                                    Private &bull; Only you
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <MemberAvatarStack type="personal" size="sm" theme="maroon" />
                                  {isPersonalSelected && (
                                    <Check className="w-3.5 h-3.5 text-[#881337] stroke-[2.6]" />
                                  )}
                                </div>
                              </button>
                            );
                          })()}

                          {/* Garage Groups List */}
                          {vehicleFamilies.map((fam) => {
                            const isSelected = ownershipType === "family_shared" && familyId === fam.id;
                            return (
                              <button
                                key={fam.id}
                                type="button"
                                onClick={() => {
                                  setOwnershipType("family_shared");
                                  setFamilyId(fam.id);
                                  setIsShareMenuOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer transition-colors border",
                                  isSelected
                                    ? "bg-[#FCEEF1]/75 border-[#881337]/30"
                                    : "bg-transparent border-transparent hover:bg-[#FDF6F7]"
                                )}
                              >
                                <div className="min-w-0">
                                  <span className="text-[12.5px] font-bold text-[#4A0D1D] block leading-tight truncate">
                                    {fam.name}
                                  </span>
                                  <span className="text-[10.2px] font-medium text-[#8F5A66] block mt-0.5">
                                    Group Vault &bull; {fam.members_count}{" "}
                                    {fam.members_count === 1 ? "Member" : "Members"}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <MemberAvatarStack
                                    members={fam.members_preview}
                                    count={fam.members_count}
                                    type="family"
                                    size="sm"
                                    theme="maroon"
                                  />
                                  {isSelected && (
                                    <Check className="w-3.5 h-3.5 text-[#881337] stroke-[2.6]" />
                                  )}
                                </div>
                              </button>
                            );
                          })}

                          {/* Collapsible Existing Other Groups (Exact same style as EMI / Sub / Doc) */}
                          {otherOwnedFamilies.length > 0 && (
                            <div className="pt-1 mt-1 border-t border-[#FCEEF1]">
                              <button
                                type="button"
                                onClick={() => setShowOtherGarageGroups((p) => !p)}
                                aria-expanded={showOtherGarageGroups}
                                className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left hover:bg-[#FDF6F7] transition-colors cursor-pointer touch-manipulation"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[11px] font-bold text-[#6B0F2B] truncate">
                                    Existing EMI / Sub / Doc Groups
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded-full bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] text-[10px] font-extrabold leading-none shrink-0">
                                    {otherOwnedFamilies.length}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0 text-[10.5px] font-bold text-[#881337]">
                                  <span>{showOtherGarageGroups ? "Hide" : "Show"}</span>
                                  <ChevronDown
                                    className={cn(
                                      "w-3.5 h-3.5 transition-transform duration-150",
                                      showOtherGarageGroups && "rotate-180"
                                    )}
                                  />
                                </div>
                              </button>

                              {showOtherGarageGroups && (
                                <div className="mt-1 space-y-1 max-h-44 overflow-y-auto pr-0.5 animate-in fade-in duration-150">
                                  {otherOwnedFamilies.map((fam) => {
                                    const isBusy = enablingGarageFamilyId === fam.id;
                                    const existingScopes = normalizeGroupFeatures(fam.features)
                                      .map((f) => GROUP_FEATURE_CONFIG[f].rowBadgeLabel)
                                      .join(", ");
                                    return (
                                      <button
                                        key={fam.id}
                                        type="button"
                                        disabled={enablingGarageFamilyId !== null}
                                        onClick={async () => {
                                          if (enablingGarageFamilyId !== null) return;
                                          setEnablingGarageFamilyId(fam.id);
                                          setGarageGroupError(null);
                                          try {
                                            const nextFeatures = mergeGroupFeature(
                                              fam.features,
                                              "vehicle"
                                            );
                                            await familyService.updateFamily(fam.id, {
                                              features: nextFeatures,
                                            });
                                            await refreshWorkspaces(true);
                                            setOwnershipType("family_shared");
                                            setFamilyId(fam.id);
                                            setShowOtherGarageGroups(false);
                                            setIsShareMenuOpen(false);
                                            showToast(`Garage enabled on ${fam.name}!`);
                                          } catch {
                                            setGarageGroupError("Could not enable Garage for this group.");
                                          } finally {
                                            setEnablingGarageFamilyId(null);
                                          }
                                        }}
                                        className="w-full px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-left bg-[#FFFDFE] hover:bg-[#FDF6F7] border border-[#F7E5E9] hover:border-[#ECCBD4] text-[#4A0D1D] transition-colors cursor-pointer touch-manipulation disabled:opacity-60"
                                      >
                                        <div className="min-w-0">
                                          <span className="text-[11.5px] font-bold text-[#4A0D1D] block truncate">
                                            {fam.name}
                                          </span>
                                          <span className="text-[9.8px] font-medium text-[#8F5A66] block truncate">
                                            {existingScopes} &bull; {fam.members_count || 1}{" "}
                                            {(fam.members_count || 1) === 1 ? "Member" : "Members"}
                                          </span>
                                        </div>
                                        <span className="px-2 py-1 rounded-lg bg-[#FCEEF1] border border-[#ECCBD4] text-[#6B0F2B] text-[10.5px] font-bold shrink-0">
                                          {isBusy ? "Adding..." : "+ Use for Garage"}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                          {garageGroupError && (
                            <p className="text-[11px] font-semibold text-rose-600 px-2">
                              {garageGroupError}
                            </p>
                          )}

                          {/* Exact EMI-style Footer Row */}
                          <div className="px-2 pt-2 mt-1 border-t border-[#FCEEF1] flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#8F5A66] text-[11px] font-medium">
                              {vehicleFamilies.length === 0
                                ? "Need a shared Garage group?"
                                : "Share with a new group?"}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setIsShareMenuOpen(false);
                                router.push("/family/new?feature=vehicle");
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#FCEEF1] hover:bg-[#F7DCE2] border border-[#ECCBD4] text-[#6B0F2B] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Create Garage Group</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card 3: Automated Reminder Alerts (Exact mirror of DocumentFormWizard!) */}
                  <div className="space-y-2" ref={reminderTimeRef}>
                    <h2 className="text-[15px] font-black text-[#4A0D1D]">
                      Automated Reminder Alerts
                    </h2>

                    <div className="bg-white rounded-[20px] border border-[#F7E5E9] shadow-[0_4px_20px_-6px_rgba(74,13,29,0.06)] divide-y divide-[#FCEEF1]">
                      {/* 2x4 Compact Cadence Checkboxes */}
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
                                    ? "bg-[#881337] border-[#881337] text-white"
                                    : "bg-[#FCEEF1]/70 border-[#F7E5E9] text-transparent"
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
                              <span className="text-[11px] sm:text-xs font-semibold text-[#6B0F2B] truncate">
                                {opt.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      {/* Reminder Time Row */}
                      {(() => {
                        const hasActive = reminderDays.length > 0;
                        const displayTime = isUsingDefaultReminderTime
                          ? userDefaultReminderTime
                          : reminderTime;
                        return (
                          <div>
                            <div className="px-4 min-h-[52px] flex items-center justify-between gap-2">
                              <button
                                type="button"
                                disabled={!hasActive}
                                onClick={() => hasActive && setIsReminderTimeOpen((p) => !p)}
                                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer py-2 disabled:opacity-60"
                              >
                                <Clock className="w-4 h-4 text-[#881337] shrink-0" />
                                <span className="text-[13.5px] sm:text-sm font-medium text-[#6B0F2B] truncate">
                                  Reminder Time
                                </span>
                              </button>

                              {hasActive ? (
                                <button
                                  type="button"
                                  onClick={() => setIsReminderTimeOpen((p) => !p)}
                                  className="px-2 py-1 rounded-lg hover:bg-[#FCEEF1] inline-flex items-center gap-1.5 text-sm font-black text-[#4A0D1D] cursor-pointer"
                                >
                                  <span>{formatReminderTimeDisplay(displayTime)}</span>
                                  <span
                                    className={cn(
                                      "px-1.5 py-0.5 rounded-full text-[10px] font-bold border",
                                      isUsingDefaultReminderTime
                                        ? "bg-[#FDF6F7] text-[#8F5A66] border-[#F7E5E9]"
                                        : "bg-[#FCEEF1] text-[#881337] border-[#F7E5E9]"
                                    )}
                                  >
                                    {isUsingDefaultReminderTime ? "Default" : "Custom"}
                                  </span>
                                </button>
                              ) : (
                                <span className="text-xs font-semibold text-[#8F5A66]">
                                  Alerts Off
                                </span>
                              )}
                            </div>

                            {isReminderTimeOpen && hasActive && (
                              <div className="px-4 pb-3.5 pt-2.5 border-t border-[#FCEEF1] bg-[#FDF6F7] rounded-b-[20px]">
                                <ReminderTimePickerPanel
                                  theme="maroon"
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

                  {/* Gentle Non-Blocking Missing Documents Reminder on Step 3 */}
                  {currentStep === 3 && !isEditMode && missingStagedMandatory.length > 0 && (
                    <div className="rounded-2xl border border-amber-200 bg-gradient-to-r from-[#FFFBEB] via-[#FFF8E7] to-[#FCEEF1]/60 px-3.5 py-3 flex items-start gap-2.5 text-xs">
                      <FileWarning className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" strokeWidth={2} />
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-black text-[#4A0D1D]">
                          {classMeta.mandatoryDocs.length - missingStagedMandatory.length}/
                          {classMeta.mandatoryDocs.length} mandatory papers attached
                        </p>
                        <p className="text-[11px] font-semibold text-amber-900/85 leading-snug">
                          You can save now and upload{" "}
                          <span className="font-bold text-[#4A0D1D]">
                            {missingStagedMandatory
                              .map((dt) => VEHICLE_DOC_META[dt].shortLabel)
                              .join(", ")}
                          </span>{" "}
                          anytime from your Garage. We&apos;ll send a gentle reminder after 24 hours.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Bottom Navigation Buttons (Exact mirror of DocumentFormWizard) */}
              <div className="pt-2 flex items-center gap-3">
                {currentStep > 1 && (
                  <button
                    type="button"
                    disabled={isBusyMedia || isSubmitting}
                    onClick={handlePrev}
                    aria-label="Previous Step"
                    className="w-12 h-12 min-h-[48px] rounded-2xl bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] shadow-xs flex items-center justify-center text-[#4A0D1D] transition-all cursor-pointer active:scale-95 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
                  >
                    <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
                  </button>
                )}

                {currentStep < 3 ? (
                  <button
                    type="button"
                    disabled={isBusyMedia}
                    onClick={handleNext}
                    className="flex-1 h-12 min-h-[48px] rounded-2xl btn-gradient-maroon text-white text-sm font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
                  >
                    {isBusyMedia && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {isScanning
                        ? "Scanning Document..."
                        : isFetchingLink
                        ? "Importing Link..."
                        : isUploadingCustomPhoto || isAutoFetchingPhoto
                        ? "Processing Image..."
                        : "Next Step"}
                    </span>
                    {!isBusyMedia && <ChevronRight className="w-4 h-4 stroke-[2.5]" />}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting || isBusyMedia}
                    onClick={() => handleSubmit()}
                    className="flex-1 h-12 min-h-[48px] rounded-2xl btn-gradient-maroon text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed touch-manipulation"
                  >
                    {(isSubmitting || isBusyMedia) && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {isBusyMedia
                        ? "Processing Image..."
                        : isEditMode
                        ? isSubmitting
                          ? "Saving Changes..."
                          : "Save Vehicle Changes"
                        : isSubmitting
                        ? "Saving to Garage..."
                        : "Save Vehicle to Garage"}
                    </span>
                    {!isSubmitting && !isBusyMedia && <Check className="w-4 h-4 stroke-[2.8]" />}
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* RIGHT COLUMN (DESKTOP lg+): Live Garage Preview Card (Exact mirror of DocumentFormWizard!) */}
          <div
            style={{ animationDelay: "80ms" }}
            className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-24 space-y-4 animate-emi-calendar-in"
          >
            <div className="bg-white rounded-[22px] border border-[#F7E5E9] p-5 shadow-[0_4px_24px_-4px_rgba(74,13,29,0.08)] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FCEEF1] border border-[#F7E5E9] flex items-center justify-center text-[#881337] shrink-0">
                    <ClassGlyph cls={vehicleClass} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-[#8F5A66] uppercase tracking-wider block truncate">
                      {classMeta.label}
                    </span>
                    <h4 className="text-xs font-black text-[#4A0D1D] truncate">
                      {displayName}
                    </h4>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FCEEF1] text-[#881337] border border-[#F7E5E9] shrink-0">
                  <Lock className="w-2.5 h-2.5" strokeWidth={2.2} />
                  <span>Garage</span>
                </span>
              </div>

              {/* HSRP Plate + Transparent Car Cutout Stage + Private Corner Camera Button */}
              <div
                style={{
                  background: thumbGradient.background,
                  borderColor: thumbGradient.borderColor,
                }}
                className="relative rounded-2xl border min-h-36 flex flex-col items-center justify-center gap-3 p-4 transition-all"
              >
                {/* Small corner Camera button to upload user's OWN private vehicle photo */}
                <button
                  type="button"
                  disabled={isBusyMedia}
                  onClick={() => setIsPhotoPickerOpen(true)}
                  title="Change vehicle photo (AI Cutout & Gradient)"
                  aria-label="Change vehicle photo"
                  className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 hover:bg-white border border-[#F7E5E9] text-[#881337] shadow-sm flex items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUploadingCustomPhoto ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5 stroke-[2.2]" />
                  )}
                </button>

                {vehicleImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={vehicleImageUrl}
                    alt={displayName}
                    className="max-h-28 w-auto object-contain drop-shadow-[0_10px_14px_rgba(74,13,29,0.25)]"
                  />
                ) : isAutoFetchingPhoto || isUploadingCustomPhoto ? (
                  <div className="w-full max-w-[230px] rounded-2xl bg-white/95 border border-[#F7E5E9] px-3 py-2.5 space-y-2 shadow-2xs">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#881337]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span className="truncate">
                          {autoPhotoStatus || "Auto-fetching car photo..."}
                        </span>
                      </div>
                      {typeof autoPhotoProgress === "number" && (
                        <span className="font-black tabular-nums shrink-0">
                          {Math.max(0, Math.min(100, Math.round(autoPhotoProgress)))}%
                        </span>
                      )}
                    </div>
                    {typeof autoPhotoProgress === "number" && (
                      <div className="h-1.5 w-full rounded-full bg-[#881337]/15 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#881337] transition-[width] duration-200"
                          style={{ width: `${Math.max(4, Math.min(100, Math.round(autoPhotoProgress)))}%` }}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-[#FCEEF1]/80 border border-[#F7E5E9] flex items-center justify-center text-[#881337]/75">
                    <ClassGlyph cls={vehicleClass} className="w-6 h-6" />
                  </div>
                )}

                <VehicleNumberPlate
                  plate={plateDisplay}
                  isCommercial={isCommercial}
                  size="lg"
                />
              </div>

              {/* Summary Key-Value Rows */}
              <div className="space-y-2 text-xs pt-1 divide-y divide-[#FCEEF1]">
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[#8F5A66] font-medium">Owner</span>
                  <span className="font-bold text-[#4A0D1D] truncate">{ownerName || "—"}</span>
                </div>
                {variant.trim() && (
                  <div className="py-1.5 flex items-center justify-between gap-2">
                    <span className="text-[#8F5A66] font-medium">Variant</span>
                    <span className="font-bold text-[#4A0D1D] truncate">{variant}</span>
                  </div>
                )}
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[#8F5A66] font-medium">Fuel / Year</span>
                  <span className="font-bold text-[#4A0D1D] truncate">
                    {[fuelType, manufactureYear].filter(Boolean).join(" • ") || "—"}
                  </span>
                </div>
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[#8F5A66] font-medium">Next Expiry</span>
                  <span className="font-bold text-[#881337]">
                    {nextExpiry ? `${nextExpiry.label} • ${formatVehicleDate(nextExpiry.date)}` : "Add in Step 3"}
                  </span>
                </div>
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[#8F5A66] font-medium">Alerts</span>
                  <span className="font-bold text-[#6B0F2B] truncate">{reminderChipsLabel}</span>
                </div>
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[#8F5A66] font-medium">Alert Time</span>
                  <span className="font-bold text-[#4A0D1D]">
                    {reminderDays.length === 0
                      ? "Disabled"
                      : formatReminderTimeDisplay(
                          isUsingDefaultReminderTime ? userDefaultReminderTime : reminderTime
                        )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <VehiclePhotoPickerModal
        isOpen={isPhotoPickerOpen}
        onClose={() => setIsPhotoPickerOpen(false)}
        maker={maker}
        model={model}
        color={color}
        year={manufactureYear}
        vehicleId={isEditMode && editId ? editId : undefined}
        currentImageUrl={vehicleImageUrl}
        onSaved={(imgUrl, slug, tint) => {
          setVehicleImageUrl(imgUrl);
          setCatalogImageSlug(slug ?? null);
          if (tint !== undefined) setVehicleDominantTint(tint);
          setCustomPhotoFile(null);
          showToast("Vehicle photo updated!");
        }}
        onPrivatePhotoSelected={(file, previewUrl, tint) => {
          setCustomPhotoFile(file);
          setCatalogImageSlug(null);
          setVehicleImageUrl(previewUrl);
          setVehicleDominantTint(tint ?? null);
          showToast("Your photo is set privately for this vehicle only!");
        }}
      />

      <DeleteConfirmationModal
        isOpen={Boolean(deleteExistingDocTarget)}
        onClose={() => {
          if (deletingExistingDocId === null) setDeleteExistingDocTarget(null);
        }}
        onConfirm={async () => {
          if (!editId || !deleteExistingDocTarget) return;
          const target = deleteExistingDocTarget;
          setDeletingExistingDocId(target.id);
          try {
            await vehicleService.deleteDocument(editId, target.id);
            setExistingDocs((prev) => prev.filter((item) => item.id !== target.id));
            setDeleteExistingDocTarget(null);
            showToast("Document removed");
          } catch {
            showToast("Could not remove document");
          } finally {
            setDeletingExistingDocId(null);
          }
        }}
        theme="maroon"
        title="Delete Saved Document?"
        description={
          deleteExistingDocTarget ? (
            <>
              Deleting{" "}
              <strong className="text-[#4A0D1D] font-bold">
                {deleteExistingDocTarget.title ||
                  deleteExistingDocTarget.original_filename ||
                  VEHICLE_DOC_META[deleteExistingDocTarget.doc_type]?.label ||
                  deleteExistingDocTarget.doc_type.toUpperCase()}
              </strong>{" "}
              permanently removes this encrypted file from your vehicle vault.
            </>
          ) : null
        }
        confirmLabel="Yes, Delete Document"
        isDeleting={deletingExistingDocId !== null}
      />

      {successCelebration && (
        <VehicleSuccessOverlay
          vehicleName={successCelebration.vehicleName}
          plateNumber={successCelebration.plateNumber}
          isEdit={successCelebration.isEdit}
          onComplete={() =>
            router.replace(
              successCelebration.isEdit && editId
                ? `/vehicles/${editId}`
                : "/vehicles"
            )
          }
        />
      )}
    </DashboardLayout>
  );
}
