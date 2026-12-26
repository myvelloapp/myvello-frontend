"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Sparkles,
  Upload,
  Loader2,
  CheckCircle2,
  Image as ImageIcon,
  Search,
  Wand2,
  AlertCircle,
  Check,
  Lock,
} from "lucide-react";
import { extractPastelTintHexFromBlob } from "@/lib/vehicles/tintGradient";
import { vehicleService } from "@/services/vehicleService";
import { removeVehicleBackground } from "@/lib/vehicles/backgroundRemoval";
import type { VehicleImageCandidate } from "@/types/vehicle";
import { cn } from "@/lib/utils";

interface VehiclePhotoPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  maker: string;
  model: string;
  year?: number | string | null;
  vehicleId?: number;
  currentImageUrl?: string | null;
  onSaved: (imageUrl: string, slug?: string | null, dominantTint?: string | null) => void;
  onPrivatePhotoSelected?: (file: File, previewUrl: string, dominantTint?: string | null) => void;
}

export function VehiclePhotoPickerModal({
  isOpen,
  onClose,
  maker,
  model,
  year,
  vehicleId,
  currentImageUrl,
  onSaved,
  onPrivatePhotoSelected,
}: VehiclePhotoPickerModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [queryMaker, setQueryMaker] = useState(maker);
  const [queryModel, setQueryModel] = useState(model);
  const [cachedUrl, setCachedUrl] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<VehicleImageCandidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [removeBgEnabled, setRemoveBgEnabled] = useState(true);
  const [groundShadowEnabled, setGroundShadowEnabled] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStage, setProgressStage] = useState("");
  const [progressPct, setProgressPct] = useState(0);

  const [resultFile, setResultFile] = useState<File | null>(null);
  const [resultPreviewUrl, setResultPreviewUrl] = useState<string | null>(null);
  const [resultSource, setResultSource] = useState<"wikimedia" | "user_upload">("wikimedia");
  const [resultSourceUrl, setResultSourceUrl] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  const runSearch = async (m: string, mod: string) => {
    const cleanM = m.trim();
    const cleanMod = mod.trim();
    if (!cleanM && !cleanMod) return;
    setIsSearching(true);
    setErrorMsg(null);
    try {
      const res = await vehicleService.getImageCandidates(cleanM, cleanMod, year);
      setCachedUrl(res.cached_url);
      setCandidates(res.candidates || []);
      if (!res.cached_url && (!res.candidates || res.candidates.length === 0)) {
        setErrorMsg("No clean photos found. Try a shorter model name or upload your own photo.");
      }
    } catch {
      setErrorMsg("Could not search photos right now. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setQueryMaker(maker);
    setQueryModel(model);
    setResultFile(null);
    setResultPreviewUrl(null);
    setErrorMsg(null);
    if (maker.trim() || model.trim()) {
      runSearch(maker, model);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, maker, model]);

  useEffect(() => {
    if (!resultFile) {
      return;
    }
    const url = URL.createObjectURL(resultFile);
    const id = requestAnimationFrame(() => setResultPreviewUrl(url));
    return () => {
      cancelAnimationFrame(id);
      URL.revokeObjectURL(url);
      setResultPreviewUrl(null);
    };
  }, [resultFile]);

  if (!isOpen) return null;

  const processBlobToResult = async (
    blob: Blob,
    source: "wikimedia" | "user_upload",
    sourceUrl?: string
  ) => {
    setIsProcessing(true);
    setErrorMsg(null);
    setProgressPct(5);
    setProgressStage("Preparing photo...");
    try {
      const slug = `${queryMaker}-${queryModel}`.trim() || "vehicle";
      let outputFile: File;
      if (removeBgEnabled) {
        outputFile = await removeVehicleBackground(
          blob,
          slug,
          (p) => {
            setProgressStage(p.stage);
            setProgressPct(p.percent);
          },
          { addGroundShadow: groundShadowEnabled, cleanEdges: true }
        );
      } else {
        setProgressPct(90);
        setProgressStage("Preparing original photo...");
        const ext = blob.type.includes("png") ? "png" : blob.type.includes("webp") ? "webp" : "jpg";
        outputFile = new File([blob], `${slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}.${ext}`, {
          type: blob.type || "image/jpeg",
        });
      }
      setResultFile(outputFile);
      setResultSource(source);
      setResultSourceUrl(sourceUrl);
      setProgressPct(100);
      setProgressStage("Ready to save!");
    } catch (err) {
      console.error("Background removal failed:", err);
      setErrorMsg("AI background removal failed on this browser/image. Try turning off BG Removal or pick another photo.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSelectCandidate = async (cand: VehicleImageCandidate) => {
    setIsProcessing(true);
    setErrorMsg(null);
    setProgressStage("Fetching photo...");
    setProgressPct(4);
    try {
      const blob = await vehicleService.fetchProxyImageBlob(
        cand.proxy_url || cand.thumb_url || cand.image_url,
        cand.proxy_sig
      );
      await processBlobToResult(blob, "wikimedia", cand.source_url);
    } catch {
      setIsProcessing(false);
      setErrorMsg("Could not download this photo. Try another one.");
    }
  };

  const handleUploadOwnFile = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    await processBlobToResult(files[0], "user_upload");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    if (!resultFile) return;
    setIsSaving(true);
    setErrorMsg(null);
    try {
      if (resultSource === "wikimedia") {
        const res = await vehicleService.saveCatalogImage({
          maker: queryMaker.trim() || "Vehicle",
          model: queryModel.trim() || "Model",
          year,
          image: resultFile,
          source: "wikimedia",
          source_url: resultSourceUrl,
          vehicle_id: vehicleId,
        });
        if (res.image_url) {
          onSaved(res.image_url, res.slug, res.dominant_tint ?? null);
          onClose();
        }
      } else if (vehicleId) {
        // Private user upload: stored ONLY on this vehicle, NEVER in global catalog cache!
        const res = await vehicleService.uploadVehiclePhoto(vehicleId, resultFile);
        if (res.image_url) {
          onSaved(res.image_url, null, res.dominant_tint ?? null);
          onClose();
        }
      } else if (onPrivatePhotoSelected) {
        // New vehicle not yet saved: hold custom photo locally and upload privately with vehicle creation
        const tintHex = await extractPastelTintHexFromBlob(resultFile);
        const preview = URL.createObjectURL(resultFile);
        onPrivatePhotoSelected(resultFile, preview, tintHex);
        onClose();
      } else {
        setErrorMsg("Save this vehicle first before uploading a private custom photo.");
      }
    } catch {
      setErrorMsg("Failed to save PNG image to server.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUseCached = async () => {
    if (!cachedUrl) return;
    onSaved(cachedUrl, `${queryMaker}-${queryModel}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-scroll-lock="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-[#4A0D1D]/50 backdrop-blur-xs overscroll-none"
      onClick={() => !isProcessing && !isSaving && onClose()}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] sm:max-h-[90vh] bg-[#FDF6F7] rounded-t-[28px] sm:rounded-[24px] border-t sm:border border-[#F7E5E9] shadow-2xl flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#F7E5E9] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FCEEF1] border border-[#F7E5E9] text-[#881337] flex items-center justify-center shrink-0">
              <Wand2 className="w-4.5 h-4.5 stroke-[2]" />
            </div>
            <h3 className="text-[15px] sm:text-base font-black text-[#4A0D1D] truncate">
              AI Vehicle Photo Cutout
            </h3>
          </div>
          <button
            type="button"
            disabled={isProcessing || isSaving}
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#FCEEF1] hover:bg-[#F5D5DC] text-[#6B0F2B] flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95"
            aria-label="Close photo picker"
          >
            <X className="w-4 h-4 stroke-[2.2]" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!isSearching && !isProcessing) runSearch(queryMaker, queryModel);
            }}
            className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end"
          >
            <div className="space-y-1">
              <label
                htmlFor="vpp-maker"
                className="block text-[10.5px] font-bold uppercase tracking-wider text-[#8F5A66] pl-1"
              >
                Maker
              </label>
              <input
                id="vpp-maker"
                type="text"
                value={queryMaker}
                onChange={(e) => setQueryMaker(e.target.value)}
                placeholder="e.g. Maruti Suzuki"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#EED6DC] text-[13px] font-bold text-[#4A0D1D] placeholder:text-[#B58993] placeholder:font-medium shadow-2xs focus:outline-none focus:border-[#881337] focus:ring-2 focus:ring-[#881337]/15 transition-all"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="vpp-model"
                className="block text-[10.5px] font-bold uppercase tracking-wider text-[#8F5A66] pl-1"
              >
                Model
              </label>
              <input
                id="vpp-model"
                type="text"
                value={queryModel}
                onChange={(e) => setQueryModel(e.target.value)}
                placeholder="e.g. Swift"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#EED6DC] text-[13px] font-bold text-[#4A0D1D] placeholder:text-[#B58993] placeholder:font-medium shadow-2xs focus:outline-none focus:border-[#881337] focus:ring-2 focus:ring-[#881337]/15 transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || isProcessing}
              className="col-span-2 sm:col-span-1 h-11 px-5 rounded-xl btn-gradient-maroon text-white text-[13px] font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-50 active:scale-[0.98] transition-transform"
            >
              {isSearching ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4 stroke-[2.2]" />
              )}
              <span>Search</span>
            </button>
          </form>

          {/* Toggle AI BG Removal + Ground Shadow + Upload Own Photo */}
          <div className="rounded-2xl bg-white border border-[#F7E5E9] divide-y divide-[#F7E5E9] overflow-hidden">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 px-4 py-3">
              <label className="inline-flex items-center gap-2.5 text-[12.5px] font-bold text-[#4A0D1D] cursor-pointer select-none min-h-[32px]">
                <input
                  type="checkbox"
                  checked={removeBgEnabled}
                  onChange={(e) => setRemoveBgEnabled(e.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "w-4.5 h-4.5 rounded-[6px] border flex items-center justify-center shrink-0 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-[#881337]/25",
                    removeBgEnabled
                      ? "bg-[#881337] border-[#881337] text-white shadow-[0_2px_6px_-2px_rgba(136,19,55,0.45)]"
                      : "bg-white border-[#D9B4BE]"
                  )}
                >
                  {removeBgEnabled && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <Sparkles className="w-3.5 h-3.5 text-[#881337] stroke-[2]" />
                <span>Auto-remove background</span>
              </label>

              {removeBgEnabled && (
                <label className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#6B0F2B] cursor-pointer select-none min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={groundShadowEnabled}
                    onChange={(e) => setGroundShadowEnabled(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "w-4.5 h-4.5 rounded-[6px] border flex items-center justify-center shrink-0 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-[#881337]/25",
                      groundShadowEnabled
                        ? "bg-[#881337] border-[#881337] text-white shadow-[0_2px_6px_-2px_rgba(136,19,55,0.45)]"
                        : "bg-white border-[#D9B4BE]"
                    )}
                  >
                    {groundShadowEnabled && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span>Natural ground shadow</span>
                </label>
              )}
            </div>

            <div className="px-4 py-3 bg-[#FDF9FA] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#8F5A66]">
                <Lock className="w-3.5 h-3.5 text-[#881337]/70 shrink-0 stroke-[2]" />
                <span>Uploaded photos stay private to your vehicle only.</span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadOwnFile(e.target.files)}
              />
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto h-10 px-4 rounded-xl bg-[#FCEEF1] hover:bg-[#F5D5DC] border border-[#EBCAD2] text-[#881337] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-50 transition-colors active:scale-[0.98]"
              >
                <Upload className="w-3.5 h-3.5 stroke-[2.2]" />
                <span>Upload Own Photo</span>
              </button>
            </div>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Processing Progress */}
          {isProcessing && (
            <div className="rounded-2xl bg-white border border-[#F7E5E9] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-black text-[#4A0D1D]">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#881337]" />
                  <span>{progressStage || "Processing..."}</span>
                </span>
                <span className="tabular-nums text-[#881337]">{progressPct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#FCEEF1] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#9F1239] to-[#6B0F2B] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-[11px] font-medium text-[#8F5A66]">
                First time downloads the AI cutout model (~30 MB) to browser cache. Future cutouts are fast!
              </p>
            </div>
          )}

          {/* Transparent PNG Result Preview */}
          {resultPreviewUrl && !isProcessing && (
            <div className="rounded-2xl border-2 border-[#881337]/30 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {removeBgEnabled ? "Transparent PNG Cutout Ready!" : "Photo Ready!"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setResultFile(null)}
                  className="text-[11px] font-bold text-[#8F5A66] hover:text-[#4A0D1D] cursor-pointer"
                >
                  Pick another
                </button>
              </div>

              {/* Checkerboard to prove transparency */}
              <div
                className="rounded-2xl h-48 flex items-center justify-center p-4 border border-[#F7E5E9] overflow-hidden"
                style={{
                  backgroundImage:
                    "linear-gradient(45deg, #f1e6e9 25%, transparent 25%), linear-gradient(-45deg, #f1e6e9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1e6e9 75%), linear-gradient(-45deg, transparent 75%, #f1e6e9 75%)",
                  backgroundSize: "18px 18px",
                  backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0px",
                  backgroundColor: "#ffffff",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resultPreviewUrl}
                  alt="Cutout preview"
                  className="max-h-full max-w-full object-contain drop-shadow-[0_10px_14px_rgba(74,13,29,0.28)]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-gradient-maroon text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {resultSource === "wikimedia"
                      ? "Save & Apply Photo"
                      : "Save Vehicle Photo"}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Already Cached Banner */}
          {cachedUrl && !resultPreviewUrl && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-16 h-12 rounded-xl bg-white border border-emerald-200 flex items-center justify-center p-1 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cachedUrl}
                    alt="Cached vehicle PNG"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-emerald-900">
                    Saved Cutout Already Available
                  </p>
                  <p className="text-[11px] font-medium text-emerald-700">
                    Instant load • Ready to apply
                  </p>
                </div>
              </div>
              {cachedUrl !== currentImageUrl && (
                <button
                  type="button"
                  onClick={handleUseCached}
                  className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer shrink-0"
                >
                  Use This
                </button>
              )}
            </div>
          )}

          {/* Photo Suggestions Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8F5A66]">
                Photo Suggestions ({candidates.length})
              </span>
              {isSearching && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#881337]" />
              )}
            </div>

            {candidates.length === 0 && !isSearching ? (
              <div className="rounded-2xl border border-dashed border-[#F7E5E9] bg-white/60 py-8 text-center space-y-1.5">
                <ImageIcon className="w-7 h-7 text-[#8F5A66]/50 mx-auto" />
                <p className="text-xs font-bold text-[#8F5A66]">
                  Enter a car or bike name above and tap Search
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {candidates.map((cand) => (
                  <button
                    key={cand.thumb_url}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleSelectCandidate(cand)}
                    className={cn(
                      "group rounded-2xl bg-white border border-[#F7E5E9] hover:border-[#881337] overflow-hidden text-left transition-all cursor-pointer disabled:opacity-50"
                    )}
                  >
                    <div className="h-24 bg-[#FDF6F7] overflow-hidden relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cand.thumb_url}
                        alt={cand.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-2">
                      <p className="text-[10.5px] font-bold text-[#4A0D1D] truncate">
                        {cand.title}
                      </p>
                      <p className="text-[9.5px] font-semibold text-[#881337] mt-0.5">
                        {removeBgEnabled ? "Cutout BG → PNG" : "Use Original"}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
