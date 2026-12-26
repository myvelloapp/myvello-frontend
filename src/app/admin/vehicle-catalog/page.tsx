"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminService,
  VehicleCatalogItem,
  VehicleCatalogSummary,
} from "@/services/adminService";
import {
  AlertCircle,
  AlertTriangle,
  Car,
  CheckCircle2,
  Download,
  ExternalLink,
  HardDrive,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Upload,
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

export default function AdminVehicleCatalogPage() {
  const [items, setItems] = useState<VehicleCatalogItem[]>([]);
  const [summary, setSummary] = useState<VehicleCatalogSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [missingOnly, setMissingOnly] = useState(false);

  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [previewItem, setPreviewItem] = useState<VehicleCatalogItem | null>(null);

  const [replaceItem, setReplaceItem] = useState<VehicleCatalogItem | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | null>(null);
  const [optimizeWebp, setOptimizeWebp] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    adminService
      .getVehicleCatalog()
      .then((res) => {
        setItems(res.items);
        setSummary(res.summary);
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
    return () => {
      if (selectedPreviewUrl) URL.revokeObjectURL(selectedPreviewUrl);
    };
  }, [selectedPreviewUrl]);

  const openReplaceModal = (item: VehicleCatalogItem) => {
    setReplaceItem(item);
    setSelectedFile(null);
    if (selectedPreviewUrl) URL.revokeObjectURL(selectedPreviewUrl);
    setSelectedPreviewUrl(null);
    setOptimizeWebp(true);
    setUploadError(null);
    setDragActive(false);
  };

  const closeReplaceModal = () => {
    if (uploading) return;
    setReplaceItem(null);
    setSelectedFile(null);
    if (selectedPreviewUrl) URL.revokeObjectURL(selectedPreviewUrl);
    setSelectedPreviewUrl(null);
    setUploadError(null);
  };

  const handleFilePick = (file: File | null) => {
    setUploadError(null);
    if (!file) return;
    const allowed = ["image/png", "image/webp", "image/jpeg", "image/jpg"];
    if (!allowed.includes(file.type)) {
      setUploadError("Please select a PNG, WebP, or JPEG image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError("File is too large. Maximum allowed size is 8 MB.");
      return;
    }
    if (selectedPreviewUrl) URL.revokeObjectURL(selectedPreviewUrl);
    setSelectedFile(file);
    setSelectedPreviewUrl(URL.createObjectURL(file));
  };

  const handleReplaceSubmit = async () => {
    if (!replaceItem || !selectedFile) return;
    setUploading(true);
    setUploadError(null);
    setNotice(null);
    try {
      const updated = await adminService.replaceVehicleCatalogImage(
        replaceItem.id,
        selectedFile,
        optimizeWebp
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
      setNotice(
        `Replaced "${updated.maker} ${updated.model}" — all ${updated.vehicles_count} linked vehicle(s) now show the new image.`
      );
      setReplaceItem(null);
      setSelectedFile(null);
      if (selectedPreviewUrl) URL.revokeObjectURL(selectedPreviewUrl);
      setSelectedPreviewUrl(null);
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
        const hay = `${item.maker} ${item.model} ${item.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, sourceFilter, missingOnly]);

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
        {notice && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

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
              placeholder="Search maker, model, or slug (e.g. Swift, Creta, white)..."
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
                      <h3 className="text-sm font-black text-[#141210] truncate">
                        {item.maker} {item.model}
                      </h3>
                      <p className="text-[10.5px] font-mono text-stone-400 truncate mt-0.5">
                        {item.slug}
                      </p>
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
      </div>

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
            className="bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl max-w-xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-100 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-black text-[#141210]">
                  Replace Catalog Image
                </h3>
                <p className="text-xs text-stone-500 mt-0.5 truncate">
                  {replaceItem.maker} {replaceItem.model}{" "}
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

            <div className="p-5 space-y-4">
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
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#B45309]">
                    New Image
                  </p>
                  <div
                    className="h-36 rounded-xl border border-amber-200 flex items-center justify-center p-2.5"
                    style={CHECKER_STYLE}
                  >
                    {selectedPreviewUrl ? (
                      <img
                        src={selectedPreviewUrl}
                        alt="New preview"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-[11px] font-medium text-stone-400 text-center px-2">
                        Choose a file below to preview
                      </span>
                    )}
                  </div>
                </div>
              </div>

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
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-colors",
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
                  onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
                />
                <Upload className="w-5 h-5 mx-auto text-[#B45309] mb-1.5" />
                <p className="text-xs font-bold text-[#141210]">
                  {selectedFile ? selectedFile.name : "Click to select or drag & drop image"}
                </p>
                <p className="text-[10.5px] text-stone-500 mt-0.5">
                  {selectedFile
                    ? `${formatBytes(selectedFile.size)} · Click to change`
                    : "PNG, WebP, or JPEG (transparent PNG recommended · max 8 MB)"}
                </p>
              </div>

              {/* Optimize Checkbox */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E5E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={optimizeWebp}
                  onChange={(e) => setOptimizeWebp(e.target.checked)}
                  className="mt-0.5 accent-[#B45309]"
                />
                <div className="text-[11.5px]">
                  <p className="font-bold text-[#141210]">
                    Optimize to compact WebP (keeps transparency)
                  </p>
                  <p className="text-stone-500 text-[10.5px]">
                    Resizes up to 720×480 for fast loading on mobile &amp; web. Uncheck to store the exact original file.
                  </p>
                </div>
              </label>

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
                  disabled={!selectedFile || uploading}
                  className="px-4 h-9.5 rounded-xl bg-[#141210] hover:bg-stone-800 text-amber-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? "Replacing..." : "Save & Replace Globally"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
