"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminService,
  UserVehicleUploadItem,
  UserVehicleUploadsResponse,
  VehicleCatalogItem,
  VehicleCatalogSummary,
} from "@/services/adminService";
import {
  optimizeCutoutBlobToCompactWebp,
  runRawAiBackgroundRemoval,
} from "@/lib/vehicles/backgroundRemoval";
import {
  AlertCircle,
  AlertTriangle,
  Car,
  CheckCircle2,
  Download,
  ExternalLink,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  User as UserIcon,
  X,
  ZoomIn,
} from "lucide-react";
import { cn } from "@/lib/utils";

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function sourceBadgeMeta(source: string): { label: string; className: string } {
  switch (source) {
    case "admin_upload":
      return {
        label: "Admin Upload",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      };
    case "serper":
      return {
        label: "Serper",
        className: "bg-amber-50 text-[#92400E] border-amber-200/80",
      };
    case "google_cse":
      return {
        label: "Google CSE",
        className: "bg-blue-50 text-blue-700 border-blue-200/80",
      };
    case "wikimedia":
      return {
        label: "Wikimedia",
        className: "bg-stone-100 text-stone-700 border-stone-200",
      };
    case "gemini":
      return {
        label: "Gemini",
        className: "bg-violet-50 text-violet-700 border-violet-200/80",
      };
    default:
      return {
        label: source || "Unknown",
        className: "bg-stone-100 text-stone-600 border-stone-200",
      };
  }
}

const CHECKER_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(45deg, #ece8e0 25%, transparent 25%), linear-gradient(-45deg, #ece8e0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ece8e0 75%), linear-gradient(-45deg, transparent 75%, #ece8e0 75%)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
  backgroundColor: "#faf8f4",
};

async function detectAlreadyTransparent(blob: Blob): Promise<boolean> {
  if (!blob.type.includes("png") && !blob.type.includes("webp")) {
    return false;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      try {
        const w = Math.min(img.width, 64);
        const h = Math.min(img.height, 64);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(false);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const corners = [
          ctx.getImageData(0, 0, 1, 1).data[3],
          ctx.getImageData(w - 1, 0, 1, 1).data[3],
          ctx.getImageData(0, h - 1, 1, 1).data[3],
          ctx.getImageData(w - 1, h - 1, 1, 1).data[3],
        ];
        resolve(corners.filter((a) => a < 30).length >= 3);
      } catch {
        resolve(false);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };
    img.src = url;
  });
}

async function readImageDimensions(blob: Blob): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const dims = {
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
      };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export default function AdminVehicleCatalogPage() {
  const [activeTab, setActiveTab] = useState<"catalog" | "uploads">("catalog");

  const [items, setItems] = useState<VehicleCatalogItem[]>([]);
  const [summary, setSummary] = useState<VehicleCatalogSummary | null>(null);
  const [userUploads, setUserUploads] = useState<UserVehicleUploadItem[]>([]);
  const [uploadsSummary, setUploadsSummary] = useState<UserVehicleUploadsResponse["summary"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [uploadSearch, setUploadSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [missingOnly, setMissingOnly] = useState(false);

  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [previewItem, setPreviewItem] = useState<VehicleCatalogItem | null>(null);
  const [previewUpload, setPreviewUpload] = useState<UserVehicleUploadItem | null>(null);

  const [replaceItem, setReplaceItem] = useState<VehicleCatalogItem | null>(null);
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [preparedFile, setPreparedFile] = useState<File | null>(null);
  const [preparedPreviewUrl, setPreparedPreviewUrl] = useState<string | null>(null);
  const [preparedDims, setPreparedDims] = useState<{ width: number; height: number } | null>(null);
  const [preparedNote, setPreparedNote] = useState<string | null>(null);
  const [autoRemoveBg, setAutoRemoveBg] = useState(true);
  const [addGroundShadow, setAddGroundShadow] = useState(true);
  const [hqCutout, setHqCutout] = useState(false);
  const [autoResizeWebp, setAutoResizeWebp] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [processStage, setProcessStage] = useState<string>("");
  const [processPercent, setProcessPercent] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const processRunRef = useRef(0);
  const cachedCutoutRef = useRef<{ sourceFile: File; quality: "balanced" | "hq"; blob: Blob } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      adminService.getVehicleCatalog(),
      adminService.getUserVehicleUploads().catch((uploadErr) => {
        setError(
          (uploadErr as { response?: { data?: { message?: string } } })?.response?.data?.message ||
            "Could not load user-uploaded vehicle photos."
        );
        return null;
      }),
    ])
      .then(([catalogRes, uploadsRes]) => {
        setItems(catalogRes.items);
        setSummary(catalogRes.summary);
        if (uploadsRes) {
          setUserUploads(uploadsRes.items);
          setUploadsSummary(uploadsRes.summary);
        }
      })
      .catch((err) => {
        setError(err?.response?.data?.message || "Could not load vehicle catalog images.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    return () => {
      if (preparedPreviewUrl) URL.revokeObjectURL(preparedPreviewUrl);
    };
  }, [preparedPreviewUrl]);

  const clearPreparedState = () => {
    processRunRef.current += 1;
    setProcessing(false);
    setProcessStage("");
    setProcessPercent(0);
    setPreparedFile(null);
    setPreparedDims(null);
    setPreparedNote(null);
    setPreparedPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const runImagePreparation = useCallback(
    async (
      file: File,
      slug: string,
      opts: {
        removeBg: boolean;
        resizeWebp: boolean;
        shadow: boolean;
        hq: boolean;
        forceBgRemoval?: boolean;
      }
    ) => {
      const runId = processRunRef.current + 1;
      processRunRef.current = runId;
      setUploadError(null);
      setProcessing(true);
      setProcessStage("Inspecting image...");
      setProcessPercent(5);

      const quality: "balanced" | "hq" = opts.hq ? "hq" : "balanced";

      try {
        let outputFile: File = file;
        let note = "Original file (unmodified)";

        if (opts.removeBg) {
          const alreadyTransparent = opts.forceBgRemoval
            ? false
            : await detectAlreadyTransparent(file);

          if (runId !== processRunRef.current) return;

          if (alreadyTransparent) {
            if (opts.resizeWebp || opts.shadow) {
              setProcessStage(
                opts.shadow ? "Already transparent — adding shadow & resizing..." : "Already transparent — trimming & resizing..."
              );
              setProcessPercent(80);
              outputFile = await optimizeCutoutBlobToCompactWebp(file, slug, {
                addGroundShadow: opts.shadow,
                cleanEdges: true,
              });
              note = opts.shadow
                ? "Already transparent · natural shadow + 520×360 WebP"
                : "Already transparent · trimmed & resized to 520×360 WebP";
            } else {
              note = "Already transparent · original size kept";
            }
          } else {
            let rawCutoutBlob: Blob;
            const cached = cachedCutoutRef.current;
            if (
              !opts.forceBgRemoval &&
              cached &&
              cached.sourceFile === file &&
              cached.quality === quality
            ) {
              rawCutoutBlob = cached.blob;
              setProcessStage("Updating shadow & edges...");
              setProcessPercent(90);
            } else {
              rawCutoutBlob = await runRawAiBackgroundRemoval(
                file,
                (p) => {
                  if (runId !== processRunRef.current) return;
                  setProcessStage(p.stage);
                  setProcessPercent(p.percent);
                },
                quality
              );
              if (runId !== processRunRef.current) return;
              cachedCutoutRef.current = { sourceFile: file, quality, blob: rawCutoutBlob };
            }

            setProcessStage(opts.shadow ? "Cleaning edges & adding shadow..." : "Cleaning edges & resizing...");
            setProcessPercent(96);
            outputFile = await optimizeCutoutBlobToCompactWebp(rawCutoutBlob, slug, {
              addGroundShadow: opts.shadow,
              cleanEdges: true,
            });
            note = `${opts.hq ? "HQ AI" : "AI"} cutout${opts.shadow ? " + natural ground shadow" : ""} · 520×360 WebP`;
          }
        } else if (opts.resizeWebp) {
          setProcessStage("Trimming & resizing to compact WebP...");
          setProcessPercent(65);
          outputFile = await optimizeCutoutBlobToCompactWebp(file, slug, {
            addGroundShadow: false,
            cleanEdges: false,
          });
          note = "Trimmed & resized to 520×360 WebP (BG kept)";
        }

        if (runId !== processRunRef.current) return;

        const dims = await readImageDimensions(outputFile);
        if (runId !== processRunRef.current) return;

        const nextUrl = URL.createObjectURL(outputFile);
        setPreparedFile(outputFile);
        setPreparedDims(dims);
        setPreparedNote(note);
        setPreparedPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
      } catch (err) {
        if (runId !== processRunRef.current) return;
        console.warn("Catalog image preparation failed:", err);
        setUploadError(
          "AI background removal failed in this browser. Falling back to resized original or try disabling AI cutout."
        );
        try {
          const fallbackFile = opts.resizeWebp
            ? await optimizeCutoutBlobToCompactWebp(file, slug)
            : file;
          if (runId !== processRunRef.current) return;
          const dims = await readImageDimensions(fallbackFile);
          const nextUrl = URL.createObjectURL(fallbackFile);
          setPreparedFile(fallbackFile);
          setPreparedDims(dims);
          setPreparedNote(
            opts.resizeWebp ? "Fallback: resized to 520×360 WebP (BG kept)" : "Original file"
          );
          setPreparedPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return nextUrl;
          });
        } catch {
          // Keep null preview so user can retry
        }
      } finally {
        if (runId === processRunRef.current) {
          setProcessing(false);
          setProcessStage("");
          setProcessPercent(0);
        }
      }
    },
    []
  );

  const openReplaceModal = (item: VehicleCatalogItem) => {
    clearPreparedState();
    cachedCutoutRef.current = null;
    setReplaceItem(item);
    setRawFile(null);
    setAutoRemoveBg(true);
    setAddGroundShadow(true);
    setHqCutout(false);
    setAutoResizeWebp(true);
    setUploadError(null);
    setDragActive(false);
  };

  const closeReplaceModal = () => {
    if (uploading) return;
    clearPreparedState();
    cachedCutoutRef.current = null;
    setReplaceItem(null);
    setRawFile(null);
    setUploadError(null);
  };

  const handleFilePick = (file: File | null) => {
    setUploadError(null);
    if (!file || !replaceItem) return;
    const allowed = ["image/png", "image/webp", "image/jpeg", "image/jpg"];
    if (!allowed.includes(file.type)) {
      setUploadError("Please select a PNG, WebP, or JPEG image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError("File is too large. Maximum allowed size is 8 MB.");
      return;
    }
    cachedCutoutRef.current = null;
    setRawFile(file);
    void runImagePreparation(file, replaceItem.slug, {
      removeBg: autoRemoveBg,
      resizeWebp: autoResizeWebp,
      shadow: addGroundShadow,
      hq: hqCutout,
    });
  };

  const handleToggleRemoveBg = (checked: boolean) => {
    setAutoRemoveBg(checked);
    if (rawFile && replaceItem) {
      void runImagePreparation(rawFile, replaceItem.slug, {
        removeBg: checked,
        resizeWebp: autoResizeWebp,
        shadow: addGroundShadow,
        hq: hqCutout,
      });
    }
  };

  const handleToggleGroundShadow = (checked: boolean) => {
    setAddGroundShadow(checked);
    if (rawFile && replaceItem) {
      void runImagePreparation(rawFile, replaceItem.slug, {
        removeBg: autoRemoveBg,
        resizeWebp: autoResizeWebp,
        shadow: checked,
        hq: hqCutout,
      });
    }
  };

  const handleToggleHqCutout = (checked: boolean) => {
    setHqCutout(checked);
    if (rawFile && replaceItem && autoRemoveBg) {
      void runImagePreparation(rawFile, replaceItem.slug, {
        removeBg: true,
        resizeWebp: autoResizeWebp,
        shadow: addGroundShadow,
        hq: checked,
      });
    }
  };

  const handleToggleResizeWebp = (checked: boolean) => {
    setAutoResizeWebp(checked);
    if (rawFile && replaceItem) {
      void runImagePreparation(rawFile, replaceItem.slug, {
        removeBg: autoRemoveBg,
        resizeWebp: checked,
        shadow: addGroundShadow,
        hq: hqCutout,
      });
    }
  };

  const handleReplaceSubmit = async () => {
    if (!replaceItem || !preparedFile || processing) return;
    setUploading(true);
    setUploadError(null);
    setToast(null);
    try {
      // Avoid double WebP compression on the server when the browser already produced the compact WebP.
      const serverOptimize = autoResizeWebp && !preparedFile.type.includes("webp");
      const updated = await adminService.replaceVehicleCatalogImage(
        replaceItem.id,
        preparedFile,
        serverOptimize
      );
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      setSummary((prev) => {
        if (!prev) return prev;
        const sizeDelta = updated.file_size - replaceItem.file_size;
        const missingDelta =
          (updated.file_exists ? 0 : 1) - (replaceItem.file_exists ? 0 : 1);
        const nextSources = { ...prev.sources };
        if (replaceItem.source !== updated.source) {
          nextSources[replaceItem.source] = Math.max(
            0,
            (nextSources[replaceItem.source] ?? 1) - 1
          );
          if (nextSources[replaceItem.source] === 0) {
            delete nextSources[replaceItem.source];
          }
          nextSources[updated.source] = (nextSources[updated.source] ?? 0) + 1;
        }
        return {
          ...prev,
          total_bytes: Math.max(0, prev.total_bytes + sizeDelta),
          missing_files: Math.max(0, prev.missing_files + missingDelta),
          sources: nextSources,
        };
      });
      setToast(
        `Replaced "${updated.maker} ${updated.model}" — all ${updated.vehicles_count} linked vehicle(s) now show the new image.`
      );
      clearPreparedState();
      setReplaceItem(null);
      setRawFile(null);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to replace image. Please try again.";
      setUploadError(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (item: VehicleCatalogItem) => {
    setDownloadingId(item.id);
    setError(null);
    try {
      const ext = item.extension || "webp";
      await adminService.downloadVehicleCatalogImage(item.id, `${item.slug}.${ext}`);
    } catch {
      setError(`Could not download image for ${item.maker} ${item.model}.`);
    } finally {
      setDownloadingId(null);
    }
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (missingOnly && item.file_exists) return false;
      if (sourceFilter !== "all" && item.source !== sourceFilter) return false;
      if (q) {
        const yearHay = `${item.model_year ?? ""} ${(item.linked_years || []).join(" ")}`;
        const hay = `${item.maker} ${item.model} ${item.slug} ${yearHay}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, sourceFilter, missingOnly]);

  const filteredUploads = useMemo(() => {
    const q = uploadSearch.trim().toLowerCase();
    if (!q) return userUploads;
    return userUploads.filter((u) => {
      const hay = `${u.maker || ""} ${u.model || ""} ${u.year || ""} ${u.color || ""} ${u.user?.name || ""} ${u.user?.email || ""} ${u.user?.phone || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [userUploads, uploadSearch]);

  const filterChips = [
    { key: "all", label: "All", count: summary?.total ?? items.length },
    { key: "serper", label: "Serper", count: summary?.sources?.serper ?? 0 },
    { key: "admin_upload", label: "Admin Upload", count: summary?.sources?.admin_upload ?? 0 },
    { key: "google_cse", label: "Google CSE", count: summary?.sources?.google_cse ?? 0 },
    { key: "wikimedia", label: "Wikimedia", count: summary?.sources?.wikimedia ?? 0 },
  ].filter((c) => c.key === "all" || c.count > 0 || sourceFilter === c.key);

  return (
    <AdminShell
      title="Vehicle Catalog Images"
      subtitle="Inspect, download, and replace shared reusable vehicle photos across all user garages and apps."
      headerAction={
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E0] text-xs font-bold text-[#141210] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Section Tabs */}
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white border border-[#E7E5E0] shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("catalog")}
            className={cn(
              "px-3.5 h-9 rounded-xl text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center gap-2",
              activeTab === "catalog"
                ? "bg-[#141210] text-amber-400"
                : "text-stone-600 hover:bg-stone-100"
            )}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Shared Catalog</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] tabular-nums",
                activeTab === "catalog" ? "bg-amber-400/20 text-amber-300" : "bg-[#FAF8F4] text-stone-500"
              )}
            >
              {summary?.total ?? items.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("uploads")}
            className={cn(
              "px-3.5 h-9 rounded-xl text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center gap-2",
              activeTab === "uploads"
                ? "bg-[#141210] text-amber-400"
                : "text-stone-600 hover:bg-stone-100"
            )}
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>User Uploads</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] tabular-nums",
                activeTab === "uploads" ? "bg-amber-400/20 text-amber-300" : "bg-[#FAF8F4] text-stone-500"
              )}
            >
              {uploadsSummary?.total ?? userUploads.length}
            </span>
          </button>
        </div>

        {activeTab === "uploads" ? (
          <div className="space-y-4">
            {/* User Uploads Summary KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                    Uploaded Photos
                  </p>
                  <UserIcon className="w-4 h-4 text-[#B45309]" />
                </div>
                <p className="text-2xl font-black text-[#141210] mt-1 tabular-nums">
                  {uploadsSummary?.total ?? userUploads.length}
                </p>
                <p className="text-[10.5px] text-stone-400 font-medium">Read-only preview</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                    Storage Used
                  </p>
                  <HardDrive className="w-4 h-4 text-stone-500" />
                </div>
                <p className="text-2xl font-black text-[#141210] mt-1 tabular-nums">
                  {formatBytes(uploadsSummary?.total_bytes ?? 0)}
                </p>
                <p className="text-[10.5px] text-stone-400 font-medium">Private custom folder</p>
              </div>

              <div
                className={cn(
                  "bg-white rounded-2xl border p-4 shadow-2xs",
                  (uploadsSummary?.missing_files ?? 0) > 0
                    ? "border-rose-300 ring-1 ring-rose-500/10"
                    : "border-[#E7E5E0]"
                )}
              >
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                    Missing Files
                  </p>
                  <AlertTriangle
                    className={cn(
                      "w-4 h-4",
                      (uploadsSummary?.missing_files ?? 0) > 0 ? "text-rose-600" : "text-emerald-600"
                    )}
                  />
                </div>
                <p
                  className={cn(
                    "text-2xl font-black mt-1 tabular-nums",
                    (uploadsSummary?.missing_files ?? 0) > 0 ? "text-rose-600" : "text-emerald-700"
                  )}
                >
                  {uploadsSummary?.missing_files ?? 0}
                </p>
                <p className="text-[10.5px] text-stone-400 font-medium">Broken disk references</p>
              </div>
            </div>

            {/* Search Bar */}
            <div className="bg-white rounded-2xl border border-[#E7E5E0] p-3.5 shadow-2xs flex items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={uploadSearch}
                  onChange={(e) => setUploadSearch(e.target.value)}
                  placeholder="Search vehicle name, color, or user name/email/phone..."
                  className="w-full h-9.5 pl-9 pr-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-medium text-[#141210] placeholder:text-stone-400 focus:outline-none focus:border-[#B45309]"
                />
              </div>
              <span className="hidden sm:inline-flex items-center px-2.5 h-8 rounded-lg bg-stone-100 border border-stone-200 text-[10.5px] font-bold text-stone-600 shrink-0">
                View Only
              </span>
            </div>

            {!loading && filteredUploads.length === 0 && (
              <div className="bg-white rounded-2xl border border-[#E7E5E0] p-12 text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-[#FAF8F4] border border-[#E7E5E0] mx-auto flex items-center justify-center text-stone-400">
                  <UserIcon className="w-5 h-5" />
                </div>
                <p className="text-sm font-black text-[#141210]">
                  {userUploads.length === 0 ? "No user-uploaded photos yet" : "No matching uploads found"}
                </p>
                <p className="text-xs text-stone-500">
                  {userUploads.length === 0
                    ? "Custom photos uploaded privately by users for their vehicles will appear here for inspection."
                    : "Try clearing your search query."}
                </p>
              </div>
            )}

            {filteredUploads.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredUploads.map((item) => {
                  const title = [item.maker, item.model, item.year].filter(Boolean).join(" ") || `Vehicle #${item.id}`;
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "bg-white rounded-2xl border overflow-hidden shadow-2xs flex flex-col",
                        item.file_exists ? "border-[#E7E5E0]" : "border-rose-300 ring-1 ring-rose-500/10"
                      )}
                    >
                      <div
                        className="relative h-40 border-b border-[#EFEAE0] flex items-center justify-center p-3 group"
                        style={CHECKER_STYLE}
                      >
                        {item.file_exists && item.image_url ? (
                          <>
                            <img
                              src={item.image_url}
                              alt={title}
                              className="max-h-full max-w-full object-contain cursor-zoom-in"
                              loading="lazy"
                              onClick={() => setPreviewUpload(item)}
                            />
                            <button
                              type="button"
                              onClick={() => setPreviewUpload(item)}
                              className="absolute bottom-2 right-2 w-7 h-7 rounded-lg bg-[#141210]/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              title="Inspect full size"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <div className="text-center text-rose-600 space-y-1">
                            <AlertTriangle className="w-6 h-6 mx-auto" />
                            <p className="text-[11px] font-bold">File missing on disk</p>
                          </div>
                        )}

                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full border border-stone-200 bg-white/95 text-stone-700 text-[10px] font-bold">
                          User Upload
                        </span>

                        {item.color && (
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-white/95 border border-[#E7E5E0] text-[10px] font-bold text-stone-600 max-w-[110px] truncate">
                            {item.color}
                          </span>
                        )}
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-black text-[#141210] truncate" title={title}>
                            {title}
                          </h3>
                          {item.user && (
                            <p className="text-[11px] font-semibold text-[#B45309] truncate mt-0.5">
                              {item.user.name}
                              {item.user.email || item.user.phone
                                ? ` · ${item.user.email || item.user.phone}`
                                : ""}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[10.5px] font-semibold text-stone-500 pt-2 mt-auto border-t border-stone-100 tabular-nums">
                          <span>
                            {item.width && item.height ? `${item.width}×${item.height}` : "—"}
                            {item.extension ? ` · ${item.extension.toUpperCase()}` : ""}
                          </span>
                          <span>{item.file_exists ? formatBytes(item.file_size) : "0 B"}</span>
                        </div>

                        {item.updated_at && (
                          <p className="text-[10px] text-stone-400 font-medium tabular-nums">
                            Updated {new Date(item.updated_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
        <>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                Catalog Images
              </p>
              <ImageIcon className="w-4 h-4 text-[#B45309]" />
            </div>
            <p className="text-2xl font-black text-[#141210] mt-1 tabular-nums">
              {summary?.total ?? items.length}
            </p>
            <p className="text-[10.5px] text-stone-400 font-medium">Shared reusable photos</p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                Linked Vehicles
              </p>
              <Car className="w-4 h-4 text-[#B45309]" />
            </div>
            <p className="text-2xl font-black text-[#141210] mt-1 tabular-nums">
              {summary?.total_vehicles_linked ?? 0}
            </p>
            <p className="text-[10.5px] text-stone-400 font-medium">Across all garages</p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E7E5E0] p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                Storage Used
              </p>
              <HardDrive className="w-4 h-4 text-stone-500" />
            </div>
            <p className="text-2xl font-black text-[#141210] mt-1 tabular-nums">
              {formatBytes(summary?.total_bytes ?? 0)}
            </p>
            <p className="text-[10.5px] text-stone-400 font-medium">Public catalog folder</p>
          </div>

          <div
            className={cn(
              "bg-white rounded-2xl border p-4 shadow-2xs",
              (summary?.missing_files ?? 0) > 0
                ? "border-rose-300 ring-1 ring-rose-500/10"
                : "border-[#E7E5E0]"
            )}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider">
                Missing Files
              </p>
              <AlertTriangle
                className={cn(
                  "w-4 h-4",
                  (summary?.missing_files ?? 0) > 0 ? "text-rose-600" : "text-emerald-600"
                )}
              />
            </div>
            <p
              className={cn(
                "text-2xl font-black mt-1 tabular-nums",
                (summary?.missing_files ?? 0) > 0 ? "text-rose-600" : "text-emerald-700"
              )}
            >
              {summary?.missing_files ?? 0}
            </p>
            <p className="text-[10.5px] text-stone-400 font-medium">Broken disk references</p>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white rounded-2xl border border-[#E7E5E0] p-3.5 shadow-2xs flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search maker, model, year, or slug (e.g. City, 2024, white)..."
              className="w-full h-9.5 pl-9 pr-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] text-xs font-medium text-[#141210] placeholder:text-stone-400 focus:outline-none focus:border-[#B45309]"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {filterChips.map((chip) => {
              const active = sourceFilter === chip.key && !missingOnly;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => {
                    setMissingOnly(false);
                    setSourceFilter(chip.key);
                  }}
                  className={cn(
                    "px-2.5 h-8 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer inline-flex items-center gap-1.5",
                    active
                      ? "bg-[#141210] text-amber-400 border-[#141210]"
                      : "bg-[#FAF8F4] text-stone-600 border-[#E7E5E0] hover:bg-stone-100"
                  )}
                >
                  <span>{chip.label}</span>
                  <span
                    className={cn(
                      "text-[10px] px-1.5 py-0.2 rounded-full tabular-nums",
                      active ? "bg-amber-400/20 text-amber-300" : "bg-white text-stone-500"
                    )}
                  >
                    {chip.count}
                  </span>
                </button>
              );
            })}

            {(summary?.missing_files ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => setMissingOnly((v) => !v)}
                className={cn(
                  "px-2.5 h-8 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer inline-flex items-center gap-1.5",
                  missingOnly
                    ? "bg-rose-600 text-white border-rose-600"
                    : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                )}
              >
                <AlertTriangle className="w-3 h-3" />
                <span>Missing ({summary?.missing_files})</span>
              </button>
            )}
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading && items.length === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-[#F3EFE8] border border-[#E7E5E0]" />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredItems.length === 0 && (
          <div className="bg-white rounded-2xl border border-[#E7E5E0] p-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF8F4] border border-[#E7E5E0] mx-auto flex items-center justify-center text-stone-400">
              <ImageIcon className="w-5 h-5" />
            </div>
            <p className="text-sm font-black text-[#141210]">No catalog images found</p>
            <p className="text-xs text-stone-500">
              {items.length === 0
                ? "Shared vehicle images will appear here automatically as vehicles are added."
                : "Try clearing your search or selecting another source filter."}
            </p>
          </div>
        )}

        {/* Catalog Image Grid */}
        {filteredItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {filteredItems.map((item) => {
              const badge = sourceBadgeMeta(item.source);
              const displayYear = item.model_year ?? item.linked_years?.[0] ?? null;
              const displayTitle = `${item.maker} ${item.model}${displayYear ? ` ${displayYear}` : ""}`;
              const googleImagesUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                `${displayTitle} side view`
              )}`;
              return (
                <div
                  key={item.id}
                  className={cn(
                    "bg-white rounded-2xl border overflow-hidden shadow-2xs flex flex-col",
                    item.file_exists ? "border-[#E7E5E0]" : "border-rose-300 ring-1 ring-rose-500/10"
                  )}
                >
                  {/* Image Preview (Checkerboard shows transparency clearly) */}
                  <div
                    className="relative h-40 border-b border-[#EFEAE0] flex items-center justify-center p-3 group"
                    style={CHECKER_STYLE}
                  >
                    {item.file_exists && item.image_url ? (
                      <>
                        <img
                          src={item.image_url}
                          alt={`${item.maker} ${item.model}`}
                          className="max-h-full max-w-full object-contain cursor-zoom-in"
                          loading="lazy"
                          onClick={() => setPreviewItem(item)}
                        />
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="absolute bottom-2 right-2 w-7 h-7 rounded-lg bg-[#141210]/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Inspect full size"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <div className="text-center text-rose-600 space-y-1">
                        <AlertTriangle className="w-6 h-6 mx-auto" />
                        <p className="text-[11px] font-bold">File missing on disk</p>
                      </div>
                    )}

                    <span
                      className={cn(
                        "absolute top-2 left-2 px-2 py-0.5 rounded-full border text-[10px] font-bold",
                        badge.className
                      )}
                    >
                      {badge.label}
                    </span>

                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-white/95 border border-[#E7E5E0] text-[10px] font-extrabold text-[#141210] tabular-nums">
                      {item.vehicles_count} {item.vehicles_count === 1 ? "vehicle" : "vehicles"}
                    </span>
                  </div>

                  {/* Metadata */}
                  <div className="p-3.5 flex-1 flex flex-col gap-2.5">
                    <div className="min-w-0">
                      <h3
                        className="text-sm font-black text-[#141210] truncate"
                        title={displayTitle}
                      >
                        {displayTitle}
                      </h3>
                      <p className="text-[10.5px] font-mono text-stone-400 truncate mt-0.5">
                        {item.slug}
                      </p>
                      {item.linked_years && item.linked_years.length > 1 && (
                        <p className="text-[10px] font-semibold text-stone-500 mt-1 truncate tabular-nums">
                          Shared across years: {item.linked_years.join(", ")}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[10.5px] font-semibold text-stone-500 pt-2 border-t border-stone-100 tabular-nums">
                      <span>
                        {item.width && item.height
                          ? `${item.width}×${item.height}`
                          : "—"}
                        {item.extension ? ` · ${item.extension.toUpperCase()}` : ""}
                      </span>
                      <span>{item.file_exists ? formatBytes(item.file_size) : "0 B"}</span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-auto">
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        disabled={!item.file_exists || downloadingId === item.id}
                        className="flex-1 h-8.5 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-[#E7E5E0] text-[11.5px] font-bold text-[#141210] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{downloadingId === item.id ? "Saving..." : "Download"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openReplaceModal(item)}
                        className="flex-1 h-8.5 rounded-xl bg-[#141210] hover:bg-stone-800 text-amber-400 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Replace</span>
                      </button>

                      <a
                        href={googleImagesUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Search Google Images for "${displayTitle} side view"`}
                        className="w-8.5 h-8.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-[#B45309] flex items-center justify-center shrink-0"
                      >
                        <Search className="w-3.5 h-3.5" />
                      </a>

                      {item.source_url && (
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open original source"
                          className="w-8.5 h-8.5 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-[#E7E5E0] text-stone-500 flex items-center justify-center shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </>
        )}
      </div>

      {/* Full-size User Upload Preview Modal (Read-only) */}
      {previewUpload && previewUpload.image_url && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewUpload(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-black text-[#141210] truncate">
                  {[previewUpload.maker, previewUpload.model, previewUpload.year].filter(Boolean).join(" ") || `Vehicle #${previewUpload.id}`}
                </h3>
                <p className="text-[11px] text-stone-500 truncate">
                  Uploaded by{" "}
                  <span className="font-bold text-[#141210]">
                    {previewUpload.user?.name || "Unknown user"}
                  </span>
                  {previewUpload.user?.email || previewUpload.user?.phone
                    ? ` (${previewUpload.user.email || previewUpload.user.phone})`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewUpload(null)}
                className="w-8 h-8 rounded-lg hover:bg-stone-100 flex items-center justify-center text-stone-500 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              className="p-6 flex items-center justify-center min-h-[280px] max-h-[65vh]"
              style={CHECKER_STYLE}
            >
              <img
                src={previewUpload.image_url}
                alt={[previewUpload.maker, previewUpload.model].filter(Boolean).join(" ") || "Vehicle photo"}
                className="max-h-[55vh] max-w-full object-contain"
              />
            </div>
            <div className="px-5 py-3 border-t border-stone-100 flex items-center justify-between gap-3 flex-wrap">
              <p className="text-[11px] text-stone-500 font-medium tabular-nums">
                {previewUpload.width && previewUpload.height
                  ? `${previewUpload.width}×${previewUpload.height}px`
                  : "Unknown size"}{" "}
                · {formatBytes(previewUpload.file_size)}
                {previewUpload.color ? ` · ${previewUpload.color}` : ""}
              </p>
              <span className="px-2.5 py-1 rounded-lg bg-stone-100 border border-stone-200 text-[10.5px] font-bold text-stone-600">
                Read-only preview
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Full-size Preview Modal */}
      {previewItem && previewItem.image_url && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-black text-[#141210] truncate">
                  {previewItem.maker} {previewItem.model}
                  {(previewItem.model_year ?? previewItem.linked_years?.[0])
                    ? ` ${previewItem.model_year ?? previewItem.linked_years?.[0]}`
                    : ""}
                </h3>
                <p className="text-[11px] font-mono text-stone-400 truncate">
                  {previewItem.slug}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="w-8 h-8 rounded-lg hover:bg-stone-100 flex items-center justify-center text-stone-500 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              className="p-6 flex items-center justify-center min-h-[280px] max-h-[65vh]"
              style={CHECKER_STYLE}
            >
              <img
                src={previewItem.image_url}
                alt={`${previewItem.maker} ${previewItem.model}`}
                className="max-h-[55vh] max-w-full object-contain"
              />
            </div>
            <div className="px-5 py-3 border-t border-stone-100 flex items-center justify-between gap-3 flex-wrap">
              <p className="text-[11px] text-stone-500 font-medium tabular-nums">
                {previewItem.width && previewItem.height
                  ? `${previewItem.width}×${previewItem.height}px`
                  : "Unknown size"}{" "}
                · {formatBytes(previewItem.file_size)} · Used by {previewItem.vehicles_count} vehicle(s)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(previewItem)}
                  className="px-3 h-8.5 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-[#E7E5E0] text-xs font-bold text-[#141210] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = previewItem;
                    setPreviewItem(null);
                    openReplaceModal(target);
                  }}
                  className="px-3 h-8.5 rounded-xl bg-[#141210] hover:bg-stone-800 text-amber-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Replace</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Replace Image Modal */}
      {replaceItem && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeReplaceModal}
        >
          <div
            className="bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl max-w-xl w-full max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-100 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-base font-black text-[#141210]">
                  Replace Catalog Image
                </h3>
                <p className="text-xs text-stone-500 mt-0.5 truncate">
                  {replaceItem.maker} {replaceItem.model}
                  {(replaceItem.model_year ?? replaceItem.linked_years?.[0])
                    ? ` ${replaceItem.model_year ?? replaceItem.linked_years?.[0]}`
                    : ""}{" "}
                  <span className="font-mono text-stone-400">({replaceItem.slug})</span>
                </p>
              </div>
              <button
                type="button"
                onClick={closeReplaceModal}
                disabled={uploading}
                className="w-8 h-8 rounded-lg hover:bg-stone-100 flex items-center justify-center text-stone-500 cursor-pointer disabled:opacity-40"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* Side-by-side preview */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-stone-500">
                    Current Image
                  </p>
                  <div
                    className="h-36 rounded-xl border border-[#E7E5E0] flex items-center justify-center p-2.5"
                    style={CHECKER_STYLE}
                  >
                    {replaceItem.file_exists && replaceItem.image_url ? (
                      <img
                        src={replaceItem.image_url}
                        alt="Current"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-[11px] font-bold text-rose-600">
                        Missing file
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-stone-400 font-medium tabular-nums truncate">
                    {replaceItem.width && replaceItem.height
                      ? `${replaceItem.width}×${replaceItem.height}px`
                      : "—"}
                    {replaceItem.file_exists ? ` · ${formatBytes(replaceItem.file_size)}` : ""}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#B45309]">
                      New Image (Final)
                    </p>
                    {rawFile && !processing && (
                      <button
                        type="button"
                        onClick={() =>
                          void runImagePreparation(rawFile, replaceItem.slug, {
                            removeBg: true,
                            resizeWebp: autoResizeWebp,
                            shadow: addGroundShadow,
                            hq: hqCutout,
                            forceBgRemoval: true,
                          })
                        }
                        className="text-[10px] font-bold text-[#B45309] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        title="Force AI background removal even if corners look transparent"
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>Re-cut AI</span>
                      </button>
                    )}
                  </div>
                  <div
                    className="h-36 rounded-xl border border-amber-200 flex items-center justify-center p-2.5 relative overflow-hidden"
                    style={CHECKER_STYLE}
                  >
                    {processing ? (
                      <div className="text-center px-3 space-y-2 w-full">
                        <Loader2 className="w-5 h-5 animate-spin text-[#B45309] mx-auto" />
                        <p className="text-[10.5px] font-bold text-[#141210] leading-tight">
                          {processStage || "Processing image..."}
                        </p>
                        <div className="h-1.5 rounded-full bg-stone-200/80 overflow-hidden max-w-[160px] mx-auto">
                          <div
                            className="h-full rounded-full bg-[#B45309] transition-all"
                            style={{ width: `${Math.max(5, Math.min(100, processPercent))}%` }}
                          />
                        </div>
                      </div>
                    ) : preparedPreviewUrl ? (
                      <img
                        src={preparedPreviewUrl}
                        alt="New preview"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-[11px] font-medium text-stone-400 text-center px-2">
                        Choose a file below to preview
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-stone-500 font-medium tabular-nums truncate">
                    {processing
                      ? `${processPercent}% complete...`
                      : preparedFile
                      ? `${preparedDims ? `${preparedDims.width}×${preparedDims.height}px · ` : ""}${formatBytes(preparedFile.size)}`
                      : "Target: max 520×360 WebP"}
                  </p>
                </div>
              </div>

              {preparedNote && !processing && (
                <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[11px] text-emerald-800 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{preparedNote}</span>
                </div>
              )}

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFilePick(e.dataTransfer.files?.[0] || null);
                }}
                onClick={() => !uploading && fileInputRef.current?.click()}
                className={cn(
                  "rounded-xl border-2 border-dashed p-4 text-center cursor-pointer transition-colors",
                  dragActive
                    ? "border-[#B45309] bg-amber-50/60"
                    : "border-[#E7E5E0] bg-[#FAF8F4] hover:border-amber-300"
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/webp,image/jpeg"
                  className="hidden"
                  onChange={(e) => {
                    handleFilePick(e.target.files?.[0] || null);
                    e.target.value = "";
                  }}
                />
                <Upload className="w-4.5 h-4.5 mx-auto text-[#B45309] mb-1" />
                <p className="text-xs font-bold text-[#141210]">
                  {rawFile ? rawFile.name : "Click to select or drag & drop any vehicle photo"}
                </p>
                <p className="text-[10.5px] text-stone-500 mt-0.5">
                  {rawFile
                    ? `Original: ${formatBytes(rawFile.size)} · Click to choose another`
                    : "PNG, WebP, or JPEG (max 8 MB) — AI auto-cuts background & resizes"}
                </p>
              </div>

              {/* Automatic Processing Options */}
              <div className="space-y-2">
                <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/80 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoRemoveBg}
                    onChange={(e) => handleToggleRemoveBg(e.target.checked)}
                    disabled={uploading}
                    className="mt-0.5 accent-[#B45309]"
                  />
                  <div className="text-[11.5px]">
                    <p className="font-bold text-[#141210] inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                      <span>Auto-remove background (AI cutout · Free)</span>
                    </p>
                    <p className="text-stone-500 text-[10.5px]">
                      Runs in your browser using WebGPU when available (0% server load, ₹0 cost).
                    </p>
                  </div>
                </label>

                {autoRemoveBg && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="flex items-start gap-2 p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={addGroundShadow}
                        onChange={(e) => handleToggleGroundShadow(e.target.checked)}
                        disabled={uploading}
                        className="mt-0.5 accent-[#B45309]"
                      />
                      <div className="text-[11px]">
                        <p className="font-bold text-[#141210]">Natural ground shadow</p>
                        <p className="text-stone-500 text-[10px]">
                          Instant 2-layer tire contact shadow
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-2 p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hqCutout}
                        onChange={(e) => handleToggleHqCutout(e.target.checked)}
                        disabled={uploading}
                        className="mt-0.5 accent-[#B45309]"
                      />
                      <div className="text-[11px]">
                        <p className="font-bold text-[#141210]">HQ edges (fp32)</p>
                        <p className="text-stone-500 text-[10px]">
                          Finer mirrors &amp; spokes (slower 1st load)
                        </p>
                      </div>
                    </label>
                  </div>
                )}

                <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoResizeWebp}
                    onChange={(e) => handleToggleResizeWebp(e.target.checked)}
                    disabled={uploading}
                    className="mt-0.5 accent-[#B45309]"
                  />
                  <div className="text-[11.5px]">
                    <p className="font-bold text-[#141210]">
                      Auto-trim margins &amp; resize to 520×360 WebP
                    </p>
                    <p className="text-stone-500 text-[10.5px]">
                      Matches the exact compact catalog cutout size (~20–60 KB) used across all MyVello apps.
                    </p>
                  </div>
                </label>
              </div>

              {/* Impact Note */}
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-[#92400E] font-medium">
                This saves a new versioned filename so cache refreshes automatically.{" "}
                <span className="font-bold">
                  All {replaceItem.vehicles_count} linked vehicle(s)
                </span>{" "}
                will immediately show the new image across Web, PWA, and mobile apps.
              </div>

              {uploadError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeReplaceModal}
                  disabled={uploading}
                  className="px-4 h-9.5 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E0] text-xs font-bold text-stone-700 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleReplaceSubmit}
                  disabled={!preparedFile || processing || uploading}
                  className="px-4 h-9.5 rounded-xl bg-[#141210] hover:bg-stone-800 text-amber-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {processing
                      ? "Processing..."
                      : uploading
                      ? "Replacing..."
                      : "Save & Replace Globally"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification (bottom-right on desktop, bottom-center on mobile) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#141210] text-white border border-stone-800 shadow-[0_12px_32px_-8px_rgba(20,18,16,0.35)] text-xs font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </AdminShell>
  );
}
