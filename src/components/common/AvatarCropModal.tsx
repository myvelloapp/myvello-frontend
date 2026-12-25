"use client";

import React, {
  useState,
  useCallback,
  useRef,
  useEffect,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import Cropper, { Point, Area } from "react-easy-crop";
import {
  X,
  Upload,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Check,
  AlertCircle,
  Camera,
  Trash2,
} from "@/components/icons/SolarIcons";
import getCroppedImg from "@/lib/cropImage";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils";

interface AvatarCropModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCropCompleteSave: (croppedDataUrl: string) => Promise<void>;
  onRemoveAvatar?: () => Promise<void> | void;
  currentAvatarUrl?: string | null;
  userName?: string;
}

const emptySubscribe = () => () => {};

/**
 * Bottom-sheet modal for uploading, cropping, rotating, and saving a user's circular avatar.
 */
export function AvatarCropModal({
  isOpen,
  onClose,
  onCropCompleteSave,
  onRemoveAvatar,
  currentAvatarUrl,
}: AvatarCropModalProps) {
  const { isSubscriptionTheme, isDocumentTheme, isVehicleTheme, isDashboardTheme } = useWorkspace();
  // undefined = inherit currentAvatarUrl; null = explicitly cleared; string = newly picked data URL
  const [draftImageSrc, setDraftImageSrc] = useState<string | null | undefined>(
    undefined
  );
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const imageSrc =
    draftImageSrc !== undefined ? draftImageSrc : currentAvatarUrl || null;

  const handleClose = useCallback(() => {
    if (isSaving) return;
    setDraftImageSrc(undefined);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setErrorMessage(null);
    onClose();
  }, [isSaving, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, handleClose]);

  const onCropComplete = useCallback(
    (_croppedArea: Area, croppedPixels: Area) => {
      setCroppedAreaPixels(croppedPixels);
    },
    []
  );

  if (!isOpen || !mounted) return null;

  const processFile = (file: File) => {
    setErrorMessage(null);

    if (file.size > 8 * 1024 * 1024) {
      setErrorMessage("Image exceeds 8MB. Choose a smaller photo.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image (JPG, PNG, WEBP, GIF).");
      return;
    }

    const reader = new FileReader();
    reader.addEventListener("load", () => {
      const dataUrl = reader.result as string;
      setDraftImageSrc(dataUrl);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
    });
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleRemove = async () => {
    if (onRemoveAvatar && currentAvatarUrl && imageSrc === currentAvatarUrl) {
      await onRemoveAvatar();
      return;
    }
    setDraftImageSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setErrorMessage(null);
  };

  const handleSaveCroppedImage = async () => {
    if (!imageSrc || !croppedAreaPixels) return;

    setIsSaving(true);
    setErrorMessage(null);

    try {
      const croppedBase64 = await getCroppedImg(imageSrc, croppedAreaPixels, rotation);
      await onCropCompleteSave(croppedBase64);
      setDraftImageSrc(undefined);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      onClose();
    } catch (err) {
      console.error("Crop error:", err);
      setErrorMessage("Could not process image. Please try another photo.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetCenter = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  return createPortal(
    <div
      onClick={handleClose}
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-popup-backdrop select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-sheet-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-lg rounded-t-[28px] sm:rounded-[26px] shadow-2xl border-t sm:border overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88vh] animate-sheet-up sm:animate-popup-enter",
          isDashboardTheme ? "bg-[#FAF8F4] border-[#E7E5E0]" : isVehicleTheme ? "bg-[#FDF6F7] border-[#F7E5E9]" : isDocumentTheme ? "bg-[#FFF8F1] border-amber-100/80" : isSubscriptionTheme ? "bg-[#F3EFFC] border-violet-100/80" : "bg-[#EDF8F2] border-emerald-100/80"
        )}
      >
        {/* Hidden permanent file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Sheet Top Header (Matches Reminder Settings & Group Modals) */}
        <div className="px-4 sm:px-6 pt-2.5 sm:pt-5 pb-3 shrink-0">
          <div
            className={cn(
              "w-10 h-1 rounded-full mx-auto mb-3 sm:hidden",
              isDashboardTheme ? "bg-[#141210]/15" : isVehicleTheme ? "bg-[#4A0D1D]/15" : isDocumentTheme ? "bg-amber-950/15" : isSubscriptionTheme ? "bg-violet-950/15" : "bg-emerald-950/15"
            )}
          />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                id="avatar-sheet-title"
                className={cn(
                  "text-[20px] sm:text-[22px] font-black tracking-tight leading-tight",
                  isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                {imageSrc ? "Update Profile Photo" : "Upload Profile Photo"}
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {imageSrc
                  ? "Drag, zoom, or rotate to frame your photo."
                  : "Pick a clear photo from your device."}
              </p>
            </div>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleClose}
              aria-label="Close photo dialog"
              className={cn(
                "w-10 h-10 rounded-[14px] bg-white/95 hover:bg-white border border-white/90 flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 disabled:opacity-50",
                isDashboardTheme ? "text-[#141210] shadow-[0_4px_14px_-4px_rgba(20,18,16,0.12)]" : isVehicleTheme ? "text-[#4A0D1D] shadow-[0_4px_14px_-4px_rgba(74,13,29,0.12)]" : isDocumentTheme ? "text-[#451A03] shadow-[0_4px_14px_-4px_rgba(120,53,15,0.12)]" : isSubscriptionTheme ? "text-[#1E1042] shadow-[0_4px_14px_-4px_rgba(46,16,101,0.12)]" : "text-[#02361B] shadow-[0_4px_14px_-4px_rgba(2,54,27,0.12)]"
              )}
            >
              <X className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* Scrollable Sheet Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-4 space-y-3.5">
          {errorMessage && (
            <div className="p-3 rounded-[16px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 animate-emi-stat-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {!imageSrc ? (
            /* State 1: Empty Dropzone Card */
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "bg-white rounded-[22px] border p-4 sm:p-5 cursor-pointer group animate-emi-loan-in",
                isDashboardTheme ? "border-[#E7E5E0] shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]" : isVehicleTheme ? "border-[#F7E5E9] shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]" : isDocumentTheme ? "border-amber-100/85 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]" : isSubscriptionTheme ? "border-violet-100/85 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]" : "border-emerald-100/85 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]"
              )}
            >
              <div
                className={cn(
                  "border-2 border-dashed rounded-[18px] px-5 py-8 sm:py-10 text-center space-y-3 transition-colors",
                  isDashboardTheme ? "border-[#D8D1C4] group-hover:border-[#B45309] bg-[#FAF9F7]" : isVehicleTheme ? "border-[#ECCBD4] group-hover:border-[#881337] bg-[#FDF6F7]" : isDocumentTheme ? "border-amber-200/90 group-hover:border-[#EA580C] bg-[#FFFBF5]" : isSubscriptionTheme ? "border-violet-200/90 group-hover:border-[#6D28D9] bg-[#FAF8FE]" : "border-emerald-200/90 group-hover:border-[#0B8F3B] bg-[#F8FCFA]"
                )}
              >
                <div
                  className={cn(
                    "w-13 h-13 rounded-2xl border flex items-center justify-center mx-auto group-hover:scale-105 transition-transform animate-emi-thumb-pop",
                    isDashboardTheme ? "bg-[#F4F1EB] border-[#D8D1C4] text-[#92400E]" : isVehicleTheme ? "bg-[#FCEEF1] border-[#F7E5E9] text-[#881337]" : isDocumentTheme ? "bg-[#FFF3EB] border-[#FED7AA] text-[#9A3412]" : isSubscriptionTheme ? "bg-[#EFE7FE] border-[#DDD6FE] text-[#5B21B6]" : "bg-[#E9F9EF] border-[#CBEFE0] text-[#0E6A39]"
                  )}
                >
                  <Camera className="w-6 h-6 stroke-[2.1]" />
                </div>

                <div className="space-y-1">
                  <h4
                    className={cn(
                      "text-sm font-black",
                      isDashboardTheme ? "text-[#141210]" : isVehicleTheme ? "text-[#4A0D1D]" : isDocumentTheme ? "text-[#451A03]" : isSubscriptionTheme ? "text-[#1E1042]" : "text-[#02361B]"
                    )}
                  >
                    Tap to choose a photo
                  </h4>
                  <p className="text-xs text-slate-400 font-medium">
                    JPG, PNG, or WEBP up to 8MB
                  </p>
                </div>

                <div className="pt-1">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 h-9 px-5 rounded-full text-white text-xs font-bold shadow-xs",
                      isDashboardTheme ? "btn-gradient-obsidian" : isVehicleTheme ? "btn-gradient-maroon" : isDocumentTheme ? "btn-gradient-amber" : isSubscriptionTheme ? "btn-gradient-violet" : "btn-gradient-glow"
                    )}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Browse Device</span>
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* State 2: Circular Crop Card + Clean Controls */
            <div className="space-y-3 animate-emi-loan-in">
              <div
                className={cn(
                  "bg-white rounded-[22px] border p-3 space-y-3",
                  isDashboardTheme ? "border-[#E7E5E0] shadow-[0_6px_24px_-6px_rgba(20,18,16,0.08)]" : isVehicleTheme ? "border-[#F7E5E9] shadow-[0_6px_24px_-6px_rgba(74,13,29,0.08)]" : isDocumentTheme ? "border-amber-100/85 shadow-[0_6px_24px_-6px_rgba(120,53,15,0.08)]" : isSubscriptionTheme ? "border-violet-100/85 shadow-[0_6px_24px_-6px_rgba(46,16,101,0.08)]" : "border-emerald-100/85 shadow-[0_6px_24px_-6px_rgba(2,54,27,0.08)]"
                )}
              >
                {/* Crop Viewport */}
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  className="relative w-full h-60 sm:h-68 bg-slate-950 rounded-[16px] overflow-hidden"
                >
                  <Cropper
                    image={imageSrc}
                    crop={crop}
                    zoom={zoom}
                    rotation={rotation}
                    aspect={1}
                    cropShape="round"
                    showGrid={true}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onRotationChange={setRotation}
                    onCropComplete={onCropComplete}
                  />
                </div>

                {/* Zoom & Rotate Strip */}
                <div
                  className={cn(
                    "border border-slate-100 rounded-[16px] px-3 py-2 flex items-center justify-between gap-2.5",
                    isDashboardTheme ? "bg-[#FAF9F7]" : isVehicleTheme ? "bg-[#FDF6F7]" : isDocumentTheme ? "bg-[#FFFBF5]" : isSubscriptionTheme ? "bg-[#FAF8FE]" : "bg-[#F8FCFA]"
                  )}
                >
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => setZoom(Math.max(1, Number((zoom - 0.2).toFixed(2))))}
                      className={cn(
                        "w-7 h-7 rounded-full text-slate-500 hover:bg-white flex items-center justify-center transition-colors cursor-pointer shrink-0",
                        isDashboardTheme ? "hover:text-[#141210]" : isVehicleTheme ? "hover:text-[#4A0D1D]" : isDocumentTheme ? "hover:text-[#451A03]" : isSubscriptionTheme ? "hover:text-[#1E1042]" : "hover:text-[#02361B]"
                      )}
                      aria-label="Zoom out"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className={cn(
                        "w-full cursor-pointer h-1.5 bg-slate-200 rounded-lg touch-manipulation",
                        isDashboardTheme ? "accent-[#B45309]" : isVehicleTheme ? "accent-[#881337]" : isDocumentTheme ? "accent-[#EA580C]" : isSubscriptionTheme ? "accent-[#6D28D9]" : "accent-[#0B8F3B]"
                      )}
                      aria-label="Zoom level"
                    />
                    <button
                      type="button"
                      onClick={() => setZoom(Math.min(3, Number((zoom + 0.2).toFixed(2))))}
                      className={cn(
                        "w-7 h-7 rounded-full text-slate-500 hover:bg-white flex items-center justify-center transition-colors cursor-pointer shrink-0",
                        isDashboardTheme ? "hover:text-[#141210]" : isVehicleTheme ? "hover:text-[#4A0D1D]" : isDocumentTheme ? "hover:text-[#451A03]" : isSubscriptionTheme ? "hover:text-[#1E1042]" : "hover:text-[#02361B]"
                      )}
                      aria-label="Zoom in"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="w-px h-5 bg-slate-200 shrink-0" />

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setRotation((prev) => (prev - 90) % 360)}
                      className={cn(
                        "w-8 h-8 rounded-[10px] bg-white border border-slate-200/80 flex items-center justify-center transition-all cursor-pointer active:scale-90",
                        isDashboardTheme ? "text-[#92400E] hover:border-[#D8D1C4]" : isVehicleTheme ? "text-[#881337] hover:border-[#ECCBD4]" : isDocumentTheme ? "text-[#9A3412] hover:border-orange-300" : isSubscriptionTheme ? "text-[#5B21B6] hover:border-violet-300" : "text-[#0E6A39] hover:border-emerald-300"
                      )}
                      title="Rotate left"
                      aria-label="Rotate left"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotation((prev) => (prev + 90) % 360)}
                      className={cn(
                        "w-8 h-8 rounded-[10px] bg-white border border-slate-200/80 flex items-center justify-center transition-all cursor-pointer active:scale-90",
                        isDashboardTheme ? "text-[#92400E] hover:border-[#D8D1C4]" : isVehicleTheme ? "text-[#881337] hover:border-[#ECCBD4]" : isDocumentTheme ? "text-[#9A3412] hover:border-orange-300" : isSubscriptionTheme ? "text-[#5B21B6] hover:border-violet-300" : "text-[#0E6A39] hover:border-emerald-300"
                      )}
                      title="Rotate right"
                      aria-label="Rotate right"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCenter}
                      className={cn(
                        "w-8 h-8 rounded-[10px] bg-white border border-slate-200/80 text-slate-500 flex items-center justify-center transition-all cursor-pointer active:scale-90",
                        isDashboardTheme ? "hover:text-[#141210]" : isVehicleTheme ? "hover:text-[#4A0D1D]" : isDocumentTheme ? "hover:text-[#451A03]" : isSubscriptionTheme ? "hover:text-[#1E1042]" : "hover:text-[#02361B]"
                      )}
                      title="Reset crop"
                      aria-label="Reset crop"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Change / Remove Quick Pills */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "flex-1 h-10 rounded-full bg-white border border-slate-200/85 text-xs font-bold shadow-2xs transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 active:scale-95 touch-manipulation",
                    isDashboardTheme ? "hover:bg-[#FAF9F7] text-[#141210]" : isVehicleTheme ? "hover:bg-[#FDF6F7] text-[#4A0D1D]" : isDocumentTheme ? "hover:bg-[#FFFBF5] text-[#451A03]" : isSubscriptionTheme ? "hover:bg-[#FAF8FE] text-[#1E1042]" : "hover:bg-[#F8FCFA] text-[#02361B]"
                  )}
                >
                  <Upload
                    className={cn(
                      "w-3.5 h-3.5",
                      isDashboardTheme ? "text-[#92400E]" : isVehicleTheme ? "text-[#881337]" : isDocumentTheme ? "text-[#9A3412]" : isSubscriptionTheme ? "text-[#5B21B6]" : "text-[#0E6A39]"
                    )}
                  />
                  <span>Change Photo</span>
                </button>

                <button
                  type="button"
                  onClick={handleRemove}
                  className="flex-1 h-10 rounded-full bg-white hover:bg-rose-50 border border-rose-200/80 text-rose-600 text-xs font-bold shadow-2xs transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 active:scale-95 touch-manipulation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Primary Save CTA Footer (No redundant Cancel button) */}
        {imageSrc && (
          <div className="px-4 sm:px-6 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 shrink-0">
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveCroppedImage}
              className={cn(
                "w-full min-h-[48px] h-12 rounded-full text-white text-sm font-bold shadow-lg active:scale-[0.98] transition-all cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60 touch-manipulation",
                isDashboardTheme ? "btn-gradient-obsidian shadow-amber-700/25" : isVehicleTheme ? "btn-gradient-maroon shadow-[#881337]/20" : isDocumentTheme ? "btn-gradient-amber shadow-orange-600/20" : isSubscriptionTheme ? "btn-gradient-violet shadow-violet-600/20" : "btn-gradient-glow shadow-emerald-600/20"
              )}
            >
              {isSaving ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving Photo...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Save Photo</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
