import { vehicleService } from "@/services/vehicleService";
import {
  optimizeCutoutBlobToCompactWebp,
  removeVehicleBackground,
} from "@/lib/vehicles/backgroundRemoval";
import { extractPastelTintHexFromBlob } from "@/lib/vehicles/tintGradient";

/**
 * Quick corner-pixel alpha check: skips slow AI background removal when the fetched PNG/WebP
 * already has a transparent background!
 */
async function blobAlreadyTransparent(blob: Blob): Promise<boolean> {
  if (!blob.type.includes("png") && !blob.type.includes("webp")) {
    return false;
  }
  if (typeof window === "undefined") return false;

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

const inFlightKeys = new Set<string>();
const resolvedNoneKeys = new Set<string>();

/**
 * Fully automatic zero-click car image pipeline:
 *  1. Check global cache (`maker + model + color`).
 *  2. If missing, backend picks best photo via Serper Google Images → Wikimedia fallback.
 *  3. Browser strips background via `@imgly/background-removal` (skipped if already transparent).
 *  4. Auto-trims margins, downscales to crisp 520px max-width, exports compact WebP (~20–60 KB).
 *  5. Uploads once to public global cache (`storage/app/public/vehicles/catalog/`) — no encryption.
 */
export async function autoFetchAndCutoutVehicleImage(params: {
  maker: string;
  model: string;
  variant?: string | null;
  color?: string | null;
  year?: number | string | null;
  vehicleClass?: string;
  vehicleId?: number;
  onStatus?: (label: string) => void;
  onProgress?: (percent: number | null) => void;
}): Promise<{ imageUrl: string; slug: string | null; dominantTint?: string | null } | null> {
  const maker = params.maker.trim();
  const model = params.model.trim();
  if (!maker || !model) return null;

  const dedupeKey = `${maker.toLowerCase()}|${model.toLowerCase()}|${(params.variant || "").toLowerCase()}|${(params.color || "").toLowerCase()}|${params.year || ""}`;
  if (inFlightKeys.has(dedupeKey) || resolvedNoneKeys.has(dedupeKey)) {
    return null;
  }
  inFlightKeys.add(dedupeKey);

  try {
    params.onStatus?.("Finding best car photo...");
    params.onProgress?.(4);
    const resolved = await vehicleService.autoResolveImage({
      maker,
      model,
      variant: params.variant,
      color: params.color,
      year: params.year,
      vehicle_class: params.vehicleClass,
    });

    if (resolved.status === "cached" && resolved.image_url) {
      return {
        imageUrl: resolved.image_url,
        slug: resolved.slug,
        dominantTint: resolved.dominant_tint ?? null,
      };
    }

    const pool =
      resolved.candidates && resolved.candidates.length > 0
        ? resolved.candidates
        : resolved.candidate
        ? [resolved.candidate]
        : [];

    if (resolved.status !== "candidate" || pool.length === 0) {
      resolvedNoneKeys.add(dedupeKey);
      return null;
    }

    const slugName =
      resolved.slug || `${maker}-${model}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-");

    let chosenCand = pool[0];
    let rawBlob: Blob | null = null;

    for (let i = 0; i < Math.min(pool.length, 5); i += 1) {
      const cand = pool[i];
      const proxyUrl = cand.proxy_url || cand.image_url;
      params.onStatus?.(
        resolved.provider === "serper" || resolved.provider === "google_cse"
          ? i === 0
            ? "Fetching Google car photo..."
            : `Trying alternate photo (${i + 1})...`
          : i === 0
          ? "Fetching Wikimedia photo..."
          : `Trying alternate Wikimedia photo (${i + 1})...`
      );

      try {
        const blob = await vehicleService.fetchProxyImageBlob(proxyUrl, cand.proxy_sig);
        if (blob && blob.type.startsWith("image/") && blob.size > 1500) {
          chosenCand = cand;
          rawBlob = blob;
          break;
        }
      } catch {
        // Silently advance to next ranked candidate
      }
    }

    if (!rawBlob) {
      return null;
    }

    let finalFile: File;
    let isCutoutImage = false;
    const alreadyClear = await blobAlreadyTransparent(rawBlob);
    if (alreadyClear) {
      params.onStatus?.("Optimizing transparent WebP...");
      params.onProgress?.(85);
      finalFile = await optimizeCutoutBlobToCompactWebp(rawBlob, slugName);
      isCutoutImage = true;
    } else {
      try {
        finalFile = await removeVehicleBackground(rawBlob, slugName, (p) => {
          params.onStatus?.(p.stage);
          params.onProgress?.(p.percent);
        });
        isCutoutImage = true;
      } catch (bgErr) {
        console.warn("AI background removal failed, saving compact original WebP:", bgErr);
        params.onStatus?.("Optimizing compact car WebP...");
        params.onProgress?.(85);
        finalFile = await optimizeCutoutBlobToCompactWebp(rawBlob, slugName);
        isCutoutImage = false;
      }
    }

    // Strictly extract gradient tint ONLY from the post-cutout image (never raw uncut BG)
    const cutoutTint = isCutoutImage
      ? await extractPastelTintHexFromBlob(finalFile)
      : null;

    params.onStatus?.("Saving compact WebP...");
    params.onProgress?.(95);
    const saved = await vehicleService.saveCatalogImage({
      maker,
      model,
      color: params.color,
      year: params.year,
      image: finalFile,
      source:
        resolved.provider === "serper"
          ? "serper"
          : resolved.provider === "google_cse"
          ? "google_cse"
          : "wikimedia",
      source_url: chosenCand.source_url,
      vehicle_id: params.vehicleId,
    });

    if (saved.image_url) {
      return {
        imageUrl: saved.image_url,
        slug: saved.slug,
        dominantTint: isCutoutImage ? (cutoutTint ?? saved.dominant_tint ?? null) : null,
      };
    }
    return null;
  } catch (err) {
    console.warn("Auto vehicle image cutout error:", err);
    return null;
  } finally {
    inFlightKeys.delete(dedupeKey);
  }
}
