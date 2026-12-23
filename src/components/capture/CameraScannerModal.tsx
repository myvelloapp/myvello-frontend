"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import {
  Camera,
  X,
  RotateCcw,
  Trash2,
  Sparkles,
  ImagePlus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  SwitchCamera,
} from "lucide-react";
import { MAX_SCAN_IMAGES } from "@/lib/omniParser/receiptExtractor";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

interface CapturedPage {
  id: string;
  file: File;
  previewUrl: string;
}

interface CameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanPages: (files: File[]) => Promise<void>;
  scanStatus?: string | null;
  scanError?: string | null;
  theme?: "emerald" | "violet" | "amber";
  title?: string;
  subtitle?: string;
  scanButtonLabel?: string;
}

export function CameraScannerModal({
  isOpen,
  onClose,
  onScanPages,
  scanStatus,
  scanError,
  theme = "emerald",
  title = "Camera Loan Scanner",
  subtitle = "Snap 1 or multiple pages (Sanction Letter, Schedule, Receipt) — scanned locally",
  scanButtonLabel = "Scan & Auto-Fill",
}: CameraScannerModalProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isOpen || !mounted) return null;

  return createPortal(
    <CameraScannerModalInner
      onClose={onClose}
      onScanPages={onScanPages}
      scanStatus={scanStatus}
      scanError={scanError}
      theme={theme}
      title={title}
      subtitle={subtitle}
      scanButtonLabel={scanButtonLabel}
    />,
    document.body
  );
}

function CameraScannerModalInner({
  onClose,
  onScanPages,
  scanStatus,
  scanError,
  theme = "emerald",
  title = "Camera Loan Scanner",
  subtitle = "Snap 1 or multiple pages (Sanction Letter, Schedule, Receipt) — scanned locally",
  scanButtonLabel = "Scan & Auto-Fill",
}: Omit<CameraScannerModalProps, "isOpen">) {
  const isAmber = theme === "amber";
  const isViolet = theme === "violet";
  const [pages, setPages] = useState<CapturedPage[]>([]);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraState, setCameraState] = useState<"starting" | "ready" | "unavailable">("starting");
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewPageId, setPreviewPageId] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const pagesRef = useRef<CapturedPage[]>([]);

  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const revokeCapturedUrls = useCallback(() => {
    pagesRef.current.forEach((p) => {
      try {
        URL.revokeObjectURL(p.previewUrl);
      } catch {
        // ignore
      }
    });
    pagesRef.current = [];
  }, []);

  const clearCapturedPages = useCallback(() => {
    revokeCapturedUrls();
    setPages([]);
    setPreviewPageId(null);
  }, [revokeCapturedUrls]);

  // Revoke any remaining preview object URLs on modal unmount
  useEffect(() => {
    return () => {
      revokeCapturedUrls();
    };
  }, [revokeCapturedUrls]);

  // Start / restart live viewfinder stream when modal opens or facingMode changes
  useEffect(() => {
    let cancelled = false;

    const startCamera = async () => {
      stopCameraStream();
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        if (!cancelled) {
          setCameraState("unavailable");
          setCameraMessage(
            "Live camera preview is unavailable here. Use the Native Camera or Gallery buttons below to add pages."
          );
        }
        return;
      }

      setCameraState("starting");
      setCameraMessage(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState("ready");
      } catch (err) {
        if (cancelled) return;
        const errName = (err as { name?: string })?.name || "";
        setCameraState("unavailable");
        if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
          setCameraMessage(
            "Camera permission was blocked. Allow camera access or use Native Camera / Gallery below to capture pages."
          );
        } else {
          setCameraMessage(
            "No live camera found on this device. You can still take or pick multiple photos below."
          );
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [facingMode, stopCameraStream]);

  // Escape key closes modal when not actively OCR-scanning
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onClose]);

  const appendFilesToQueue = useCallback((incomingFiles: FileList | File[]) => {
    const list = Array.from(incomingFiles).filter((f) =>
      f.type.startsWith("image/") || /\.(png|jpe?g|webp|bmp|heic|heif)$/i.test(f.name)
    );
    if (list.length === 0) return;

    setPages((prev) => {
      const remainingSlots = Math.max(0, MAX_SCAN_IMAGES - prev.length);
      if (remainingSlots === 0) return prev;
      const accepted = list.slice(0, remainingSlots).map((file, idx) => ({
        id: `${Date.now()}-${prev.length + idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      }));
      return [...prev, ...accepted];
    });
  }, []);

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || cameraState !== "ready" || pages.length >= MAX_SCAN_IMAGES) return;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 150);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const pageNum = pagesRef.current.length + 1;
        const file = new File([blob], `camera-scan-page-${pageNum}.jpg`, {
          type: "image/jpeg",
          lastModified: Date.now(),
        });
        appendFilesToQueue([file]);
      },
      "image/jpeg",
      0.92
    );
  };

  const handleRemovePage = (id: string) => {
    setPages((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) {
        try {
          URL.revokeObjectURL(target.previewUrl);
        } catch {
          // ignore
        }
      }
      return prev.filter((p) => p.id !== id);
    });
    if (previewPageId === id) {
      setPreviewPageId(null);
    }
  };

  const handleScanAll = async () => {
    if (pages.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onScanPages(pages.map((p) => p.file));
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewPage = previewPageId ? pages.find((p) => p.id === previewPageId) || null : null;
  const canAddMore = pages.length < MAX_SCAN_IMAGES;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Multi-page EMI document camera scanner"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150 select-none"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "bg-white rounded-t-[28px] sm:rounded-[26px] border-t sm:border shadow-2xl w-full max-w-xl max-h-[94dvh] flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-200",
          isAmber ? "border-[#FCE8B8]" : isViolet ? "border-violet-100/90" : "border-emerald-100/90"
        )}
      >
        {/* Top Modal Header */}
        <div className="px-4 sm:px-5 pt-3.5 pb-3 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                "w-9 h-9 rounded-xl border flex items-center justify-center shrink-0",
                isAmber
                  ? "bg-amber-50 border-amber-200/80 text-[#EA580C]"
                  : isViolet
                  ? "bg-violet-50 border-violet-200/80 text-[#6D28D9]"
                  : "bg-emerald-50 border-emerald-200/80 text-emerald-700"
              )}
            >
              <Camera className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3
                  className={cn(
                    "text-sm sm:text-base font-black truncate",
                    isAmber ? "text-[#451A03]" : isViolet ? "text-[#1E1042]" : "text-[#02361B]"
                  )}
                >
                  {title}
                </h3>
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0",
                    isAmber
                      ? "bg-amber-50 text-[#C2410C] border-amber-200/80"
                      : isViolet
                      ? "bg-violet-50 text-[#5B21B6] border-violet-200/80"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                  )}
                >
                  {pages.length}/{MAX_SCAN_IMAGES} pages
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="w-8.5 h-8.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 shrink-0"
            aria-label="Close scanner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body: Viewfinder / Page Preview + Captured Pages Strip */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {/* Viewfinder or Enlarged Page Preview */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[4/3] sm:aspect-[16/10] flex items-center justify-center border border-slate-200/80">
            {previewPage ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob object URL from camera/file */}
                <img
                  src={previewPage.previewUrl}
                  alt="Captured document preview"
                  className="w-full h-full object-contain bg-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setPreviewPageId(null)}
                  className="absolute top-3 left-3 px-3 py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-bold backdrop-blur-md inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Back to Camera</span>
                </button>
              </>
            ) : cameraState === "unavailable" ? (
              <div className="p-6 text-center max-w-sm space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 text-amber-300 flex items-center justify-center mx-auto">
                  <Camera className="w-6 h-6" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-white leading-relaxed">
                  {cameraMessage || "Use Native Camera or Gallery to add document pages."}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!canAddMore || isSubmitting}
                    onClick={() => nativeCameraInputRef.current?.click()}
                    className={cn(
                      "h-9 px-3.5 rounded-full text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45",
                      isAmber ? "btn-gradient-amber" : isViolet ? "btn-gradient-violet" : "btn-gradient-glow"
                    )}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Open Phone Camera</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canAddMore || isSubmitting}
                    onClick={() => galleryInputRef.current?.click()}
                    className="h-9 px-3.5 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Choose Photos</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover"
                />

                {/* Document Corner Alignment Guide */}
                {cameraState === "ready" && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-4 sm:inset-5 pointer-events-none rounded-xl border border-white/25"
                  >
                    <div
                      className={cn(
                        "absolute -top-px -left-px w-5 h-5 border-t-2 border-l-2 rounded-tl-xl",
                        isAmber ? "border-orange-400" : isViolet ? "border-violet-400" : "border-emerald-400"
                      )}
                    />
                    <div
                      className={cn(
                        "absolute -top-px -right-px w-5 h-5 border-t-2 border-r-2 rounded-tr-xl",
                        isAmber ? "border-orange-400" : isViolet ? "border-violet-400" : "border-emerald-400"
                      )}
                    />
                    <div
                      className={cn(
                        "absolute -bottom-px -left-px w-5 h-5 border-b-2 border-l-2 rounded-bl-xl",
                        isAmber ? "border-orange-400" : isViolet ? "border-violet-400" : "border-emerald-400"
                      )}
                    />
                    <div
                      className={cn(
                        "absolute -bottom-px -right-px w-5 h-5 border-b-2 border-r-2 rounded-br-xl",
                        isAmber ? "border-orange-400" : isViolet ? "border-violet-400" : "border-emerald-400"
                      )}
                    />
                  </div>
                )}

                {cameraState === "starting" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 text-white gap-2">
                    <Loader2
                      className={cn(
                        "w-6 h-6 animate-spin",
                        isAmber ? "text-orange-400" : isViolet ? "text-violet-400" : "text-emerald-400"
                      )}
                    />
                    <span className="text-xs font-semibold text-slate-200">Starting camera...</span>
                  </div>
                )}

                {/* Shutter Flash Feedback */}
                {isFlashing && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-white/85 pointer-events-none z-20"
                  />
                )}

                {/* Top Camera Switch & Tip Overlay */}
                {cameraState === "ready" && (
                  <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
                    <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-[10.5px] font-semibold">
                      Align page inside frame
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFacingMode((prev) => (prev === "environment" ? "user" : "environment"))
                      }
                      className="pointer-events-auto w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 text-white backdrop-blur-md flex items-center justify-center cursor-pointer transition-colors"
                      aria-label="Switch camera"
                      title="Switch camera"
                    >
                      <SwitchCamera className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Live Shutter + Secondary Native/Gallery Controls */}
                {cameraState === "ready" && (
                  <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={!canAddMore || isSubmitting}
                      onClick={() => galleryInputRef.current?.click()}
                      className="h-9 px-3 rounded-full bg-black/55 hover:bg-black/75 text-white backdrop-blur-md text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      <ImagePlus
                        className={cn(
                          "w-3.5 h-3.5",
                          isAmber ? "text-orange-300" : isViolet ? "text-violet-300" : "text-emerald-300"
                        )}
                      />
                      <span>Gallery</span>
                    </button>

                    <button
                      type="button"
                      disabled={!canAddMore || isSubmitting}
                      onClick={handleCaptureFrame}
                      aria-label="Capture page photo"
                      className={cn(
                        "w-14 h-14 rounded-full bg-white/95 hover:bg-white border-4 shadow-lg flex items-center justify-center cursor-pointer active:scale-90 transition-transform disabled:opacity-40 touch-manipulation",
                        isAmber ? "border-orange-400/90" : isViolet ? "border-violet-400/90" : "border-emerald-400/90"
                      )}
                    >
                      <span
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center text-white",
                          isAmber ? "bg-[#EA580C]" : isViolet ? "bg-[#6D28D9]" : "bg-[#1C9E30]"
                        )}
                      >
                        <Camera className="w-4.5 h-4.5" />
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!canAddMore || isSubmitting}
                      onClick={() => nativeCameraInputRef.current?.click()}
                      className="h-9 px-3 rounded-full bg-black/55 hover:bg-black/75 text-white backdrop-blur-md text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                      title="Use phone's native camera app for higher macro sharpness"
                    >
                      <Camera
                        className={cn(
                          "w-3.5 h-3.5",
                          isAmber ? "text-orange-300" : isViolet ? "text-violet-300" : "text-emerald-300"
                        )}
                      />
                      <span>HD Cam</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Hidden File Inputs for Native Camera & Multi-Photo Gallery */}
          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) appendFilesToQueue(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) appendFilesToQueue(e.target.files);
              e.target.value = "";
            }}
          />

          {/* Captured Multi-Page Queue Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span
                className={cn(
                  "font-bold",
                  isAmber ? "text-[#451A03]" : isViolet ? "text-[#1E1042]" : "text-[#02361B]"
                )}
              >
                Captured Pages {pages.length > 0 ? `(${pages.length})` : ""}
              </span>
              {pages.length > 0 && !isSubmitting && (
                <button
                  type="button"
                  onClick={clearCapturedPages}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {pages.length === 0 ? (
              <div
                className={cn(
                  "rounded-xl border border-dashed px-3 py-3 text-center",
                  isAmber
                    ? "border-amber-200/90 bg-amber-50/40"
                    : isViolet
                    ? "border-violet-200/90 bg-violet-50/40"
                    : "border-emerald-200/90 bg-emerald-50/40"
                )}
              >
                <p className="text-[11.5px] font-semibold text-slate-500">
                  Capture page 1, page 2, etc. — all pages will be merged and parsed locally on your device.
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                {pages.map((page, index) => {
                  const isActivePreview = previewPageId === page.id;
                  return (
                    <div
                      key={page.id}
                      onClick={() => setPreviewPageId(isActivePreview ? null : page.id)}
                      className={cn(
                        "relative w-20 h-24 rounded-xl overflow-hidden shrink-0 border-2 cursor-pointer transition-all group",
                        isActivePreview
                          ? isAmber
                            ? "border-[#EA580C] ring-2 ring-orange-500/25"
                            : isViolet
                            ? "border-[#6D28D9] ring-2 ring-violet-500/25"
                            : "border-emerald-600 ring-2 ring-emerald-500/25"
                          : isAmber
                          ? "border-slate-200 hover:border-amber-300"
                          : isViolet
                          ? "border-slate-200 hover:border-violet-300"
                          : "border-slate-200 hover:border-emerald-300"
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- local blob object URL thumbnail */}
                      <img
                        src={page.previewUrl}
                        alt={`Page ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-black/65 text-white text-[9.5px] font-extrabold">
                        Pg {index + 1}
                      </span>
                      {!isSubmitting && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemovePage(page.id);
                          }}
                          className="absolute top-1 right-1 w-5.5 h-5.5 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white flex items-center justify-center shadow-xs cursor-pointer"
                          aria-label={`Remove page ${index + 1}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}

                {canAddMore && !isSubmitting && (
                  <button
                    type="button"
                    onClick={() =>
                      cameraState === "ready"
                        ? handleCaptureFrame()
                        : nativeCameraInputRef.current?.click()
                    }
                    className={cn(
                      "w-20 h-24 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer transition-colors",
                      isAmber
                        ? "border-amber-300 hover:border-orange-500 bg-amber-50/50 hover:bg-amber-50 text-[#C2410C]"
                        : isViolet
                        ? "border-violet-300 hover:border-violet-500 bg-violet-50/50 hover:bg-violet-50 text-[#5B21B6]"
                        : "border-emerald-300 hover:border-emerald-500 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-700"
                    )}
                  >
                    <Camera className="w-5 h-5" />
                    <span className="text-[10px] font-bold">Add Page</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Live OCR Progress / Error Banner */}
          {scanStatus && (
            <div
              className={cn(
                "rounded-xl border px-3 py-2.5 flex items-center gap-2 text-xs font-bold",
                isAmber
                  ? "bg-amber-50 border-amber-200 text-[#451A03]"
                  : isViolet
                  ? "bg-violet-50 border-violet-200 text-[#1E1042]"
                  : "bg-emerald-50 border-emerald-200 text-[#02361B]"
              )}
            >
              <Loader2
                className={cn(
                  "w-4 h-4 animate-spin shrink-0",
                  isAmber ? "text-[#EA580C]" : isViolet ? "text-[#6D28D9]" : "text-emerald-600"
                )}
              />
              <span className="truncate">{scanStatus}</span>
            </div>
          )}

          {scanError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 flex items-start gap-2 text-xs font-semibold text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{scanError}</span>
            </div>
          )}
        </div>

        {/* Sticky Footer CTA */}
        <div className="px-4 sm:px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:pb-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-40"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={pages.length === 0 || isSubmitting}
            onClick={handleScanAll}
            className={cn(
              "flex-1 sm:flex-initial h-10 px-5 rounded-xl text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50",
              isAmber ? "btn-gradient-amber" : isViolet ? "btn-gradient-violet" : "btn-gradient-glow"
            )}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Scanning {pages.length} {pages.length === 1 ? "Page" : "Pages"}...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {scanButtonLabel} ({pages.length} {pages.length === 1 ? "Page" : "Pages"})
                </span>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
