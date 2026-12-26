"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Download,
  ExternalLink,
  FileText,
  Loader2,
  AlertCircle,
  Car,
} from "lucide-react";
import { ShieldCheck } from "@/components/icons/SolarIcons";
import { BrandLogo } from "@/components/common/BrandLogo";
import { VehicleNumberPlate } from "@/components/vehicles/VehicleNumberPlate";
import { formatVehicleDate, VEHICLE_DOC_META } from "@/lib/vehicles/presets";
import type { VehicleDocType } from "@/types/vehicle";
import {
  buildCombinedVehiclePapersPdf,
  triggerBrowserDownload,
} from "@/lib/vehicles/pdfPack";
import { cn } from "@/lib/utils";

interface SharedDoc {
  id: number;
  doc_type: VehicleDocType;
  title: string | null;
  original_filename: string | null;
  mime_type: string | null;
  file_size: number | null;
  expiry_date: string | null;
  policy_or_doc_number: string | null;
}

interface SharedPayload {
  shared_by: string;
  expires_at: string;
  vehicle: {
    id: number;
    registration_number: string;
    formatted_plate: string;
    maker: string | null;
    model: string | null;
    variant: string | null;
    vehicle_class: string;
    is_commercial: boolean;
    fuel_type: string | null;
    image_url: string | null;
    insurance_valid_upto: string | null;
    puc_valid_upto: string | null;
    rc_valid_upto: string | null;
    fitness_valid_upto: string | null;
    permit_valid_upto: string | null;
    tax_valid_upto: string | null;
  };
  documents: SharedDoc[];
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

function SharedVehicleContent() {
  const searchParams = useSearchParams();
  const token = searchParams?.get("token") || "";

  const [payload, setPayload] = useState<SharedPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("Invalid share link. Token is missing.");
      setIsLoading(false);
      return;
    }

    let active = true;
    const load = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/shared-vehicles/resolve?token=${encodeURIComponent(token)}`
        );
        const json = await res.json();
        if (!active) return;
        if (!res.ok || !json?.success) {
          setError(json?.message || "This share link has expired or is invalid.");
        } else {
          setPayload(json.data);
        }
      } catch {
        if (active) setError("Unable to load shared vehicle papers right now.");
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [token]);

  const handleDownloadAllPdf = async () => {
    if (!payload || payload.documents.length === 0 || isDownloadingAll) return;
    setIsDownloadingAll(true);
    try {
      const items = await Promise.all(
        payload.documents.map(async (doc) => {
          const url = `${API_BASE}/shared-vehicles/stream?token=${encodeURIComponent(
            token
          )}&doc_id=${doc.id}`;
          const res = await fetch(url);
          const bytes = await res.arrayBuffer();
          const meta = VEHICLE_DOC_META[doc.doc_type];
          return {
            label: meta?.shortLabel || doc.doc_type.toUpperCase(),
            mimeType: doc.mime_type || res.headers.get("content-type") || "application/pdf",
            filename: doc.original_filename || `${doc.doc_type}.pdf`,
            bytes,
          };
        })
      );
      const pdfBlob = await buildCombinedVehiclePapersPdf(items);
      const plateClean = (payload.vehicle.registration_number || "Vehicle").replace(
        /[^A-Za-z0-9]/g,
        ""
      );
      triggerBrowserDownload(pdfBlob, `${plateClean}_Vehicle_Papers.pdf`);
    } finally {
      setIsDownloadingAll(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FDF6F7] flex flex-col items-center justify-center p-6 gap-4 text-center">
        <BrandLogo className="h-11 w-auto animate-pulse" theme="vehicle" href="" />
        <div className="flex items-center gap-2 text-xs font-bold text-[#6B0F2B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#881337]" />
          <span>Loading verified vehicle papers...</span>
        </div>
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="min-h-screen bg-[#FDF6F7] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <BrandLogo className="h-10 w-auto" theme="vehicle" href="/" />
        <div className="max-w-sm w-full bg-white rounded-[24px] border border-[#F7E5E9] p-6 shadow-sm space-y-2.5">
          <AlertCircle className="w-9 h-9 text-rose-600 mx-auto" />
          <h1 className="text-base font-black text-[#4A0D1D]">Link Unavailable</h1>
          <p className="text-xs font-medium text-[#8F5A66]">
            {error || "This temporary link is invalid or has expired."}
          </p>
        </div>
      </div>
    );
  }

  const { vehicle, documents } = payload;
  const title =
    [vehicle.maker, vehicle.model, vehicle.variant].filter(Boolean).join(" ") ||
    vehicle.formatted_plate;

  const validityChips = [
    { label: "INS", date: vehicle.insurance_valid_upto },
    {
      label: vehicle.is_commercial ? "FC" : "RC",
      date: vehicle.is_commercial
        ? vehicle.fitness_valid_upto || vehicle.rc_valid_upto
        : vehicle.rc_valid_upto,
    },
    { label: "PUC", date: vehicle.puc_valid_upto },
  ];

  return (
    <div className="min-h-screen bg-[#FDF6F7] py-6 px-4 sm:py-10">
      <div className="max-w-lg mx-auto space-y-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3 px-1">
          <BrandLogo className="h-8.5 w-auto" theme="vehicle" href="/" />
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Read-Only Link</span>
          </span>
        </div>

        {/* Vehicle Summary Card */}
        <div className="bg-white rounded-[24px] border border-[#F7E5E9] shadow-[0_8px_28px_-8px_rgba(74,13,29,0.12)] overflow-hidden">
          <div className="p-4 sm:p-5 bg-gradient-to-b from-white to-[#FCEEF1]/55 border-b border-[#F7E5E9] flex items-center gap-3.5">
            <div className="w-16 h-14 rounded-2xl bg-white border border-[#F7E5E9] flex items-center justify-center p-1.5 shrink-0">
              {vehicle.image_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={vehicle.image_url}
                  alt={title}
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <Car className="w-7 h-7 text-[#881337]" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <VehicleNumberPlate
                plate={vehicle.formatted_plate}
                isCommercial={vehicle.is_commercial}
                size="sm"
              />
              <h1 className="text-base font-black text-[#4A0D1D] truncate">{title}</h1>
              <p className="text-[11px] font-semibold text-[#8F5A66]">
                Shared by {payload.shared_by} • Expires{" "}
                {new Date(payload.expires_at).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>

          {/* Core Validity Strip */}
          <div className="px-4 sm:px-5 py-3 grid grid-cols-3 gap-2 border-b border-[#FCEEF1]">
            {validityChips.map((chip) => {
              const isExpired =
                chip.date &&
                new Date(`${chip.date}T00:00:00`).getTime() < new Date().setHours(0, 0, 0, 0);
              return (
                <div
                  key={chip.label}
                  className={cn(
                    "rounded-xl border px-2.5 py-1.5 text-center",
                    !chip.date
                      ? "bg-slate-50 border-slate-200/80 text-slate-400"
                      : isExpired
                      ? "bg-rose-50 border-rose-200 text-rose-700"
                      : "bg-emerald-50/70 border-emerald-200/80 text-emerald-800"
                  )}
                >
                  <span className="text-[10px] font-black block">{chip.label}</span>
                  <span className="text-[10px] font-bold block truncate mt-0.5">
                    {chip.date ? formatVehicleDate(chip.date) : "N/A"}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Shared Documents List */}
          <div className="p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#8F5A66]">
                Verified Papers ({documents.length})
              </h2>
              {documents.length > 1 && (
                <button
                  type="button"
                  disabled={isDownloadingAll}
                  onClick={handleDownloadAllPdf}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full btn-gradient-maroon text-white text-[11px] font-extrabold cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  {isDownloadingAll ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Download className="w-3 h-3" />
                  )}
                  <span>Download All PDF</span>
                </button>
              )}
            </div>

            {documents.map((doc) => {
              const meta = VEHICLE_DOC_META[doc.doc_type];
              const viewUrl = `${API_BASE}/shared-vehicles/stream?token=${encodeURIComponent(
                token
              )}&doc_id=${doc.id}`;
              const dlUrl = `${viewUrl}&download=1`;

              return (
                <div
                  key={doc.id}
                  className="px-3.5 py-3 rounded-2xl bg-[#FDF6F7] border border-[#F7E5E9] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[#F7E5E9] text-[#881337] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#4A0D1D] truncate">
                        {meta?.label || doc.title || doc.doc_type.toUpperCase()}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[#8F5A66] truncate">
                        {doc.expiry_date
                          ? `Valid till ${formatVehicleDate(doc.expiry_date)}`
                          : doc.original_filename || "Uploaded paper"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center transition-colors"
                      title="View paper"
                      aria-label="View paper"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={dlUrl}
                      className="w-8 h-8 rounded-full bg-white hover:bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center transition-colors"
                      title="Download paper"
                      aria-label="Download paper"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-center text-[10.5px] font-semibold text-[#8F5A66]/80">
          Protected with AES-256 encryption • Powered by Myvello Garage
        </p>
      </div>
    </div>
  );
}

export default function SharedVehiclePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FDF6F7] flex flex-col items-center justify-center p-6 gap-4">
          <BrandLogo className="h-11 w-auto animate-pulse" theme="vehicle" href="" />
          <Loader2 className="w-5 h-5 animate-spin text-[#881337]" />
        </div>
      }
    >
      <SharedVehicleContent />
    </Suspense>
  );
}
