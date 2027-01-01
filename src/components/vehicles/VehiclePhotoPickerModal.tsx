"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
import {
  buildVehicleThumbnailGradient,
  detectVehicleBaseColorFromBlob,
  doesDetectedColorMatchTarget,
  extractPastelTintHexFromBlob,
} from "@/lib/vehicles/tintGradient";
import { vehicleService } from "@/services/vehicleService";
import { removeVehicleBackground } from "@/lib/vehicles/backgroundRemoval";
import type { VehicleImageCandidate } from "@/types/vehicle";
import { cn } from "@/lib/utils";

interface VehiclePhotoPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  maker: string;
  model: string;
  color?: string | null;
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
  color,
  year,
  vehicleId,
  currentImageUrl,
  onSaved,
  onPrivatePhotoSelected,
}: VehiclePhotoPickerModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [queryMaker, setQueryMaker] = useState(maker);
  const [queryModel, setQueryModel] = useState(model);
  const [queryColor, setQueryColor] = useState(color || "");
  const [cachedUrl, setCachedUrl] = useState<string | null>(null);
  const [cachedSlug, setCachedSlug] = useState<string | null>(null);
  const [cachedIsExactColor, setCachedIsExactColor] = useState(false);
  const [cachedTint, setCachedTint] = useState<string | null>(null);
  const [searchProvider, setSearchProvider] = useState<"serper" | "google_cse" | "wikimedia">("serper");
  const [candidates, setCandidates] = useState<VehicleImageCandidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [removeBgEnabled, setRemoveBgEnabled] = useState(true);
  const [groundShadowEnabled, setGroundShadowEnabled] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStage, setProgressStage] = useState("");
  const [progressPct, setProgressPct] = useState(0);

  const [resultFile, setResultFile] = useState<File | null>(null);
  const [resultTint, setResultTint] = useState<string | null>(null);
  const [resultIsCutout, setResultIsCutout] = useState(false);
  const [resultOrigin, setResultOrigin] = useState<"suggestion" | "own_upload">("own_upload");
  const [selectedSourceUrl, setSelectedSourceUrl] = useState<string | undefined>(undefined);
  const [resultPreviewUrl, setResultPreviewUrl] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const runSearch = async (m: string, mod: string, col?: string) => {
    const cleanM = m.trim();
    const cleanMod = mod.trim();
    const cleanCol = (col ?? queryColor).trim();
    if (!cleanM && !cleanMod) return;
    setIsSearching(true);
    setErrorMsg(null);
    try {
      const res = await vehicleService.getImageCandidates(cleanM, cleanMod, year, cleanCol || null);
      const extRes = res as {
        cached_dominant_tint?: string | null;
        cached_slug?: string | null;
        cached_is_exact_color?: boolean;
        provider?: string;
      };
      setCachedUrl(res.cached_url);
      setCachedSlug(extRes.cached_slug ?? res.slug ?? null);
      setCachedIsExactColor(
        typeof extRes.cached_is_exact_color === "boolean"
          ? extRes.cached_is_exact_color
          : Boolean(res.cached_url)
      );
      setCachedTint(extRes.cached_dominant_tint ?? null);
      const prov = extRes.provider;
      setSearchProvider(
        prov === "google_cse" ? "google_cse" : prov === "wikimedia" ? "wikimedia" : "serper"
      );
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
    setQueryColor(color || "");
    setResultFile(null);
    setResultTint(null);
    setResultIsCutout(false);
    setResultPreviewUrl(null);
    setErrorMsg(null);
    if (maker.trim() || model.trim()) {
      runSearch(maker, model, color || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, maker, model, color]);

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

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isOpen || !isMounted) return null;

  const processBlobToResult = async (blob: Blob) => {
    setIsProcessing(true);
    setErrorMsg(null);
    setProgressPct(5);
    setProgressStage("Preparing photo...");
    try {
      const slug = `${queryMaker}-${queryModel}`.trim() || "vehicle";
      let outputFile: File;
      let isCutout = false;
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
        isCutout = true;
      } else {
        setProgressPct(90);
        setProgressStage("Preparing original photo...");
        const ext = blob.type.includes("png") ? "png" : blob.type.includes("webp") ? "webp" : "jpg";
        outputFile = new File([blob], `${slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}.${ext}`, {
          type: blob.type || "image/jpeg",
        });
      }
      // Strictly extract gradient tint ONLY from the post-cutout image (never raw uncut BG)
      const postCutoutTint = await extractPastelTintHexFromBlob(outputFile);
      setResultIsCutout(isCutout || Boolean(postCutoutTint));
      setResultTint(postCutoutTint);
      setResultFile(outputFile);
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
    setResultOrigin("suggestion");
    setSelectedSourceUrl(cand.source_url);
    setProgressStage("Fetching photo...");
    setProgressPct(4);
    try {
      const blob = await vehicleService.fetchProxyImageBlob(
        cand.proxy_url || cand.thumb_url || cand.image_url,
        cand.proxy_sig
      );
      await processBlobToResult(blob);
    } catch {
      setIsProcessing(false);
      setErrorMsg("Could not download this photo. Try another one.");
    }
  };

  const handleUploadOwnFile = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setResultOrigin("own_upload");
    setSelectedSourceUrl(undefined);
    await processBlobToResult(files[0]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    if (!resultFile) return;
    setIsSaving(true);
    setErrorMsg(null);
    try {
      // STRICT COLOR-SAFE RULE (Option 2):
      // 1) Suggested Google/Wikimedia cutout -> publish to shared public catalog ONLY when:
      //    - Exact color slot (`maker-model-color`) is NOT cached yet
      //    - RC/selected color is present
      //    - Cutout's actual OKLCH pixel color STRICTLY MATCHES the RC color!
      // 2) Own uploaded photos OR color mismatches -> ALWAYS strictly private!
      const cleanColor = queryColor.trim();
      let canPublishSuggestion = false;
      if (
        resultOrigin === "suggestion" &&
        !cachedIsExactColor &&
        queryMaker.trim().length > 0 &&
        queryModel.trim().length > 0 &&
        cleanColor.length > 0
      ) {
        const detectedColor = await detectVehicleBaseColorFromBlob(resultFile);
        canPublishSuggestion = doesDetectedColorMatchTarget(detectedColor, cleanColor);
      }

      if (canPublishSuggestion) {
        const saved = await vehicleService.saveCatalogImage({
          maker: queryMaker.trim(),
          model: queryModel.trim(),
          color: cleanColor,
          year,
          image: resultFile,
          source: searchProvider,
          source_url: selectedSourceUrl,
          vehicle_id: vehicleId,
        });
        if (saved.image_url) {
          onSaved(
            saved.image_url,
            saved.slug ?? null,
            resultIsCutout ? (resultTint ?? saved.dominant_tint ?? null) : null
          );
          onClose();
          return;
        }
      }

      if (vehicleId) {
        const res = await vehicleService.uploadVehiclePhoto(vehicleId, resultFile);
        if (res.image_url) {
          onSaved(
            res.image_url,
            null,
            resultIsCutout ? (resultTint ?? res.dominant_tint ?? null) : null
          );
          onClose();
        }
      } else if (onPrivatePhotoSelected) {
        const tintHex = resultIsCutout
          ? (resultTint ?? (await extractPastelTintHexFromBlob(resultFile)))
          : null;
        const preview = URL.createObjectURL(resultFile);
        onPrivatePhotoSelected(resultFile, preview, tintHex);
        onClose();
      } else {
        setErrorMsg("Save this vehicle first before saving a private photo.");
      }
    } catch {
      setErrorMsg("Failed to save photo. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUseCached = async () => {
    if (!cachedUrl) return;
    onSaved(
      cachedUrl,
      cachedSlug || `${queryMaker}-${queryModel}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      cachedTint
    );
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-scroll-lock="true"
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#4A0D1D]/45 backdrop-blur-xs overscroll-none"
      onClick={() => !isProcessing && !isSaving && onClose()}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92dvh] sm:max-h-[88vh] bg-white rounded-t-[26px] sm:rounded-[24px] border border-b-0 sm:border-b border-[#F7E5E9] shadow-2xl flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[#FDF6F7]">
          <span className="w-10 h-1 rounded-full bg-[#4A0D1D]/15" />
        </div>

        {/* Header — exact match to VehicleShareDownloadModal & CustomTimeBottomSheet */}
        <div className="px-4 py-3 sm:py-3.5 bg-[#FDF6F7] border-b border-[#F7E5E9] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#F7E5E9] text-[#881337] flex items-center justify-center shrink-0">
              <Wand2 className="w-4.5 h-4.5 stroke-[2]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-[#4A0D1D] truncate leading-tight">
                AI Vehicle Photo Cutout
              </h3>
              <p className="text-[11px] font-semibold text-[#8F5A66] truncate mt-0.5">
                Auto background removal &amp; studio shadow
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isProcessing || isSaving}
            onClick={onClose}
            className="w-9 h-9 rounded-[12px] bg-white text-slate-500 hover:text-[#4A0D1D] border border-white shadow-2xs flex items-center justify-center cursor-pointer active:scale-95 shrink-0 transition-all disabled:opacity-50"
            aria-label="Close popup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body — Crisp white surface matching standard app popups */}
        <div className="p-4 overflow-y-auto space-y-3.5 bg-white">
          {/* Search Bar (Grouped compact maroon Maker / Model / RC Color + gradient Search CTA) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!isSearching && !isProcessing) runSearch(queryMaker, queryModel, queryColor);
            }}
            className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_0.85fr_auto] gap-2 items-end"
          >
            <div className="rounded-xl bg-[#FDF6F7]/70 border border-[#F7E5E9] px-3 py-1.5 focus-within:border-[#881337]/60 focus-within:bg-white transition-colors">
              <label
                htmlFor="vpp-maker"
                className="block text-[9.5px] font-bold uppercase tracking-wider text-[#8F5A66] leading-none mb-0.5"
              >
                Maker
              </label>
              <input
                id="vpp-maker"
                type="text"
                value={queryMaker}
                onChange={(e) => setQueryMaker(e.target.value)}
                placeholder="e.g. Maruti Suzuki"
                className="w-full bg-transparent border-0 p-0 text-[13px] font-bold text-[#4A0D1D] placeholder:text-[#B58993] placeholder:font-medium focus:outline-none"
              />
            </div>
            <div className="rounded-xl bg-[#FDF6F7]/70 border border-[#F7E5E9] px-3 py-1.5 focus-within:border-[#881337]/60 focus-within:bg-white transition-colors">
              <label
                htmlFor="vpp-model"
                className="block text-[9.5px] font-bold uppercase tracking-wider text-[#8F5A66] leading-none mb-0.5"
              >
                Model
              </label>
              <input
                id="vpp-model"
                type="text"
                value={queryModel}
                onChange={(e) => setQueryModel(e.target.value)}
                placeholder="e.g. Swift"
                className="w-full bg-transparent border-0 p-0 text-[13px] font-bold text-[#4A0D1D] placeholder:text-[#B58993] placeholder:font-medium focus:outline-none"
              />
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#FDF6F7]/70 border border-[#F7E5E9] px-3 py-1.5 focus-within:border-[#881337]/60 focus-within:bg-white transition-colors">
              <label
                htmlFor="vpp-color"
                className="block text-[9.5px] font-bold uppercase tracking-wider text-[#8F5A66] leading-none mb-0.5"
              >
                RC Color
              </label>
              <input
                id="vpp-color"
                type="text"
                value={queryColor}
                onChange={(e) => setQueryColor(e.target.value)}
                placeholder="e.g. Red, White"
                className="w-full bg-transparent border-0 p-0 text-[13px] font-bold text-[#4A0D1D] placeholder:text-[#B58993] placeholder:font-medium focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || isProcessing}
              className="col-span-2 sm:col-span-1 h-10 sm:h-[46px] px-5 rounded-xl btn-gradient-maroon text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50 active:scale-[0.98] transition-transform"
            >
              {isSearching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5 stroke-[2.2]" />
              )}
              <span>Search</span>
            </button>
          </form>

          {/* Toggle AI BG Removal + Ground Shadow + Upload Own Photo */}
          <div className="rounded-2xl bg-[#FDF6F7]/55 border border-[#F7E5E9] divide-y divide-[#F7E5E9] overflow-hidden">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 py-2.5">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#4A0D1D] cursor-pointer select-none min-h-[28px]">
                <input
                  type="checkbox"
                  checked={removeBgEnabled}
                  onChange={(e) => setRemoveBgEnabled(e.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "w-4 h-4 rounded-[5px] border flex items-center justify-center shrink-0 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-[#881337]/25",
                    removeBgEnabled
                      ? "bg-[#881337] border-[#881337] text-white shadow-[0_2px_6px_-2px_rgba(136,19,55,0.45)]"
                      : "bg-white border-[#D9B4BE]"
                  )}
                >
                  {removeBgEnabled && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
                <Sparkles className="w-3.5 h-3.5 text-[#881337] stroke-[2]" />
                <span>Auto-remove background</span>
              </label>

              {removeBgEnabled && (
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B0F2B] cursor-pointer select-none min-h-[28px]">
                  <input
                    type="checkbox"
                    checked={groundShadowEnabled}
                    onChange={(e) => setGroundShadowEnabled(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "w-4 h-4 rounded-[5px] border flex items-center justify-center shrink-0 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-[#881337]/25",
                      groundShadowEnabled
                        ? "bg-[#881337] border-[#881337] text-white shadow-[0_2px_6px_-2px_rgba(136,19,55,0.45)]"
                        : "bg-white border-[#D9B4BE]"
                    )}
                  >
                    {groundShadowEnabled && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <span>Natural ground shadow</span>
                </label>
              )}
            </div>

            <div className="px-3.5 py-2.5 bg-white/75 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8F5A66]">
                <Lock className="w-3 h-3 text-[#881337]/75 shrink-0 stroke-[2]" />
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
                  onClick={() => {
                    setResultFile(null);
                    setResultTint(null);
                    setResultIsCutout(false);
                  }}
                  className="text-[11px] font-bold text-[#8F5A66] hover:text-[#4A0D1D] cursor-pointer"
                >
                  Pick another
                </button>
              </div>

              {/* Post-cutout pastel gradient preview (or neutral fallback when uncut) */}
              {(() => {
                const previewGrad = buildVehicleThumbnailGradient(resultTint, resultIsCutout);
                return (
                  <div
                    className="rounded-2xl h-48 flex items-center justify-center p-4 border overflow-hidden"
                    style={{
                      background: previewGrad.background,
                      borderColor: previewGrad.borderColor,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resultPreviewUrl}
                      alt="Cutout preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                );
              })()}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-gradient-maroon text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Vehicle Photo</span>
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

            {isSearching && candidates.length === 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#F7E5E9] bg-white overflow-hidden"
                  >
                    <div className="h-24 w-full bg-[#FCEEF1]/75 animate-pulse" />
                    <div className="p-2 space-y-1.5">
                      <div className="h-2.5 w-4/5 rounded bg-[#F3DFE4] animate-pulse" />
                      <div className="h-2 w-1/2 rounded bg-[#F7E5E9] animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : candidates.length === 0 && !isSearching ? (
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
    </div>,
    document.body
  );
}
