"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Download,
  Share2,
  Check,
  Loader2,
  FileText,
  ShieldCheck,
  AlertCircle,
} from "@/components/icons/SolarIcons";
import { VehicleNumberPlate } from "@/components/vehicles/VehicleNumberPlate";
import { VehicleDocumentThumbnail } from "@/components/vehicles/VehicleDocumentThumbnail";
import { vehicleService } from "@/services/vehicleService";
import {
  buildCombinedVehiclePapersPdf,
  triggerBrowserDownload,
} from "@/lib/vehicles/pdfPack";
import {
  formatVehicleDate,
  getVehicleDisplayTitle,
  VEHICLE_DOC_META,
} from "@/lib/vehicles/presets";
import type { Vehicle, VehicleDocType, VehicleDocumentItem } from "@/types/vehicle";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/utils";

export type VehicleShareModalAction = "download" | "share";

interface VehicleShareDownloadModalProps {
  vehicle: Vehicle | null;
  action: VehicleShareModalAction;
  filterDocType?: VehicleDocType | null;
  filterDocId?: number | null;
  customTitle?: string | null;
  onClose: () => void;
  onCompleted?: () => void;
}

const DOC_ORDER: Record<string, number> = {
  rc: 1,
  insurance: 2,
  puc: 3,
  fitness: 4,
  permit: 5,
  road_tax: 6,
  invoice: 7,
  service: 8,
  other: 9,
};

function getDocExpiryTone(dateStr?: string | null) {
  if (!dateStr) return { dot: "bg-slate-300", label: "No expiry" };
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return { dot: "bg-slate-300", label: "—" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (days < 0) return { dot: "bg-rose-500", label: `Expired (${formatVehicleDate(dateStr)})` };
  if (days <= 30) return { dot: "bg-amber-500", label: `Due ${formatVehicleDate(dateStr)}` };
  return { dot: "bg-emerald-500", label: `Valid till ${formatVehicleDate(dateStr)}` };
}

export function VehicleShareDownloadModal({
  vehicle,
  action,
  filterDocType = null,
  filterDocId = null,
  customTitle = null,
  onClose,
  onCompleted,
}: VehicleShareDownloadModalProps) {
  const { showToast } = useToast();
  const [docs, setDocs] = useState<VehicleDocumentItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!vehicle) return;
    let active = true;
    const load = async () => {
      setIsLoadingDocs(true);
      try {
        const rawDocs =
          Array.isArray(vehicle.documents) && vehicle.documents.length > 0
            ? vehicle.documents
            : (await vehicleService.getVehicle(vehicle.id)).documents || [];
        if (!active) return;
        let current = rawDocs.filter((d) => d.is_current !== false);
        if (filterDocId != null) {
          current = current.filter((d) => d.id === filterDocId);
        } else if (filterDocType) {
          current = current.filter((d) => d.doc_type === filterDocType);
        }
        current.sort(
          (a, b) => (DOC_ORDER[a.doc_type] ?? 99) - (DOC_ORDER[b.doc_type] ?? 99) || a.id - b.id
        );
        setDocs(current);
        setSelectedIds(current.map((d) => d.id));
      } catch {
        if (active) {
          showToast("Failed to load vehicle documents");
          setDocs([]);
          setSelectedIds([]);
        }
      } finally {
        if (active) setIsLoadingDocs(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [vehicle, filterDocType, filterDocId, showToast]);

  const selectedDocs = useMemo(
    () => docs.filter((d) => selectedIds.includes(d.id)),
    [docs, selectedIds]
  );

  if (!vehicle) return null;

  const allSelected = docs.length > 0 && selectedIds.length === docs.length;
  const plateClean = (vehicle.registration_number || vehicle.formatted_plate || "Vehicle").replace(
    /[^A-Za-z0-9]/g,
    ""
  );

  const toggleDoc = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : docs.map((d) => d.id));
  };

  const prepareSelectedFile = async (): Promise<{ blob: Blob; filename: string; mimeType: string }> => {
    if (selectedDocs.length === 1) {
      const doc = selectedDocs[0];
      const blob = await vehicleService.fetchDocumentBlob(vehicle.id, doc.id, true);
      const ext = doc.mime_type?.includes("pdf")
        ? "pdf"
        : doc.mime_type?.includes("png")
        ? "png"
        : "jpg";
      const safeType = (doc.doc_type || "document").toUpperCase();
      const filename = doc.original_filename || `${plateClean}_${safeType}.${ext}`;
      return { blob, filename, mimeType: blob.type || doc.mime_type || "application/pdf" };
    }

    const items = await Promise.all(
      selectedDocs.map(async (doc) => {
        const blob = await vehicleService.fetchDocumentBlob(vehicle.id, doc.id, false);
        const bytes = await blob.arrayBuffer();
        const meta = VEHICLE_DOC_META[doc.doc_type];
        return {
          label: meta?.shortLabel || doc.doc_type.toUpperCase(),
          mimeType: doc.mime_type || blob.type || "application/octet-stream",
          filename: doc.original_filename || `${doc.doc_type}.pdf`,
          bytes,
        };
      })
    );

    const combinedPdf = await buildCombinedVehiclePapersPdf(items);
    const suffix = filterDocType
      ? filterDocType.toUpperCase()
      : "Vehicle_Papers";
    return {
      blob: combinedPdf,
      filename: `${plateClean}_${suffix}.pdf`,
      mimeType: "application/pdf",
    };
  };

  const handleDownload = async () => {
    if (selectedDocs.length === 0 || isBusy) return;
    setIsBusy(true);
    try {
      const { blob, filename } = await prepareSelectedFile();
      triggerBrowserDownload(blob, filename);
      if (selectedDocs.length > 1) {
        await vehicleService
          .logClientShare(vehicle.id, {
            document_ids: selectedDocs.map((d) => d.id),
            share_channel: "download",
          })
          .catch(() => {});
      }
      showToast(
        selectedDocs.length === 1
          ? "Document downloaded"
          : `${selectedDocs.length} papers downloaded as 1 PDF`
      );
      onCompleted?.();
      onClose();
    } catch {
      showToast("Failed to download vehicle papers");
    } finally {
      setIsBusy(false);
    }
  };

  const handleShare = async () => {
    if (selectedDocs.length === 0 || isBusy) return;
    setIsBusy(true);
    try {
      const { blob, filename, mimeType } = await prepareSelectedFile();
      const file = new File([blob], filename, { type: mimeType });
      const selectedDocIds = selectedDocs.map((d) => d.id);

      if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `${getVehicleDisplayTitle(vehicle)} (${vehicle.formatted_plate})`,
          text: `Vehicle papers for ${vehicle.formatted_plate}`,
          files: [file],
        });
        await vehicleService
          .logClientShare(vehicle.id, {
            document_ids: selectedDocIds,
            share_channel: "native_share",
          })
          .catch(() => {});
        onCompleted?.();
        onClose();
        return;
      }

      // Fallback: share a temporary 24h read-only link via system share sheet
      const linkData = await vehicleService.createShareLink(vehicle.id, {
        document_ids: selectedDocIds,
        expires_in_minutes: 1440,
      });

      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: `${getVehicleDisplayTitle(vehicle)} (${vehicle.formatted_plate})`,
          text: `Vehicle papers for ${vehicle.formatted_plate}`,
          url: linkData.share_url,
        });
        onCompleted?.();
        onClose();
      } else {
        await navigator.clipboard?.writeText(linkData.share_url);
        showToast("Share link copied (valid 24 hours)");
        onCompleted?.();
        onClose();
      }
    } catch (err) {
      // Ignore user cancelling the native share sheet
      if (err instanceof Error && err.name === "AbortError") return;
      showToast("Failed to share vehicle papers");
    } finally {
      setIsBusy(false);
    }
  };

  const isDownloadMode = action === "download";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#4A0D1D]/45 backdrop-blur-xs"
      onClick={() => !isBusy && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white rounded-t-[26px] sm:rounded-[24px] border border-[#F7E5E9] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[#FDF6F7]">
          <span className="w-10 h-1 rounded-full bg-[#4A0D1D]/15" />
        </div>

        {/* Header */}
        <div className="px-4 py-3 sm:py-3.5 bg-[#FDF6F7] border-b border-[#F7E5E9] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#F7E5E9] flex items-center justify-center shrink-0 overflow-hidden p-1">
              {vehicle.image_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={vehicle.image_url}
                  alt={getVehicleDisplayTitle(vehicle)}
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <FileText className="w-5 h-5 text-[#881337]" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-[#4A0D1D] truncate">
                {customTitle
                  ? customTitle
                  : filterDocId != null && docs[0]?.title
                  ? docs[0].title
                  : filterDocType
                  ? VEHICLE_DOC_META[filterDocType]?.label || getVehicleDisplayTitle(vehicle)
                  : getVehicleDisplayTitle(vehicle)}
              </h3>
              <div className="mt-0.5">
                <VehicleNumberPlate
                  plate={vehicle.formatted_plate}
                  isCommercial={vehicle.is_commercial}
                  size="sm"
                  className="h-5 text-[9.5px]"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close popup"
            className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-[#4A0D1D] border border-white shadow-2xs flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Checklist Body */}
        <div className="p-4 space-y-3 max-h-[55vh] overflow-y-auto">
          {isLoadingDocs ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-[#8F5A66]">
              <Loader2 className="w-6 h-6 animate-spin text-[#881337]" />
              <span className="text-xs font-semibold">Loading vehicle papers...</span>
            </div>
          ) : docs.length === 0 ? (
            <div className="py-8 px-4 rounded-2xl bg-[#FDF6F7] border border-[#F7E5E9] text-center space-y-2">
              <AlertCircle className="w-7 h-7 text-[#881337] mx-auto" />
              <p className="text-xs font-black text-[#4A0D1D]">No uploaded papers yet</p>
              <p className="text-[11px] text-[#8F5A66]">
                Upload RC, Insurance, or PUC inside the vehicle detail page to download or share them.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#8F5A66]">
                  Select papers ({selectedDocs.length}/{docs.length})
                </span>
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-[11px] font-extrabold text-[#881337] hover:underline cursor-pointer"
                >
                  {allSelected ? "Clear All" : "Select All"}
                </button>
              </div>

              <div className="space-y-1.5">
                {(() => {
                  const typeTotals: Record<string, number> = {};
                  for (const item of docs) {
                    typeTotals[item.doc_type] = (typeTotals[item.doc_type] || 0) + 1;
                  }
                  const typeSeen: Record<string, number> = {};
                  return docs.map((doc) => {
                    const meta = VEHICLE_DOC_META[doc.doc_type];
                    const isChecked = selectedIds.includes(doc.id);
                    const tone = getDocExpiryTone(doc.expiry_date);
                    typeSeen[doc.doc_type] = (typeSeen[doc.doc_type] || 0) + 1;
                    const isMulti = (typeTotals[doc.doc_type] || 0) > 1;
                    const baseLabel =
                      doc.doc_type === "other" && doc.title
                        ? doc.title
                        : meta?.label || doc.title || doc.doc_type.toUpperCase();
                    const rowTitle = isMulti ? `${baseLabel} #${typeSeen[doc.doc_type]}` : baseLabel;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => toggleDoc(doc.id)}
                        className={cn(
                          "w-full px-3 py-2.5 rounded-2xl border flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer",
                          isChecked
                            ? "bg-[#FCEEF1]/75 border-[#881337]/40"
                            : "bg-white hover:bg-[#FDF6F7] border-slate-200/80"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={cn(
                              "w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                              isChecked
                                ? "bg-[#881337] border-[#881337] text-white"
                                : "bg-white border-slate-300"
                            )}
                          >
                            {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </span>
                          <VehicleDocumentThumbnail
                            vehicleId={vehicle.id}
                            doc={doc}
                            borderClass={isChecked ? "border-[#E5BAC5]" : "border-[#F7E5E9]"}
                            fallbackTileClass="bg-[#FDF6F7] text-[#881337]/75"
                            className="w-9 h-9 rounded-xl"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#4A0D1D] truncate">
                              {rowTitle}
                            </p>
                            <p className="text-[10.5px] font-semibold text-[#8F5A66] flex items-center gap-1.5 mt-0.5 truncate">
                              <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", tone.dot)} />
                              <span className="truncate">
                                {isMulti && doc.original_filename
                                  ? `${doc.original_filename} • ${tone.label}`
                                  : tone.label}
                              </span>
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 shrink-0 uppercase">
                          {doc.mime_type?.includes("pdf") ? "PDF" : "IMG"}
                        </span>
                      </button>
                    );
                  });
                })()}
              </div>

              {selectedDocs.length > 1 && (
                <div className="px-3 py-2 rounded-xl bg-emerald-50/75 border border-emerald-200/75 flex items-center gap-2 text-[10.5px] font-semibold text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    All {selectedDocs.length} selected papers will be{" "}
                    {isDownloadMode ? "downloaded" : "shared"} as{" "}
                    <strong>1 combined PDF</strong>.
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Single Focused Action Button (Download OR Share) */}
        <div className="p-4 pt-3 bg-[#FDF6F7] border-t border-[#F7E5E9]">
          {isDownloadMode ? (
            <button
              type="button"
              disabled={selectedDocs.length === 0 || isBusy || isLoadingDocs}
              onClick={handleDownload}
              className="w-full h-11 rounded-xl btn-gradient-maroon text-white text-xs sm:text-sm font-extrabold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-45"
            >
              {isBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                {isBusy
                  ? "Preparing PDF..."
                  : selectedDocs.length > 1
                  ? `Download ${selectedDocs.length} Papers (Single PDF)`
                  : "Download"}
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={selectedDocs.length === 0 || isBusy || isLoadingDocs}
              onClick={handleShare}
              className="w-full h-11 rounded-xl btn-gradient-maroon text-white text-xs sm:text-sm font-extrabold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-45"
            >
              {isBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              <span>
                {isBusy
                  ? "Preparing Share..."
                  : selectedDocs.length > 1
                  ? `Share ${selectedDocs.length} Papers (Single PDF)`
                  : "Share"}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
