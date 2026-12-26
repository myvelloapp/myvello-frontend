/**
 * Browser-side AI Background Removal powered by `@imgly/background-removal` (₹0 cost forever, 0% server load),
 * followed by:
 *  1. Alpha edge cleanup (removes dust pixels & reduces bright white cutout halos),
 *  2. Automatic tight transparent-border trimming,
 *  3. Optional 2-layer natural ground shadow (wide ambient chassis shadow + tight tire contact shadows),
 *  4. Crisp 520×360 transparent WebP compression (~20–65 KB).
 */
export interface BgRemovalProgress {
  stage: string;
  percent: number;
}

export interface CutoutOptions {
  /** "balanced" = isnet_fp16 (~80 MB, fast), "hq" = isnet fp32 (~170 MB, finest edges) */
  quality?: "balanced" | "hq";
  /** Draw a realistic 2-layer studio ground shadow under detected tire contact points. Default: true */
  addGroundShadow?: boolean;
  /** Remove faint dust pixels & tone down bright edge halos on transparent cutouts. Default: true */
  cleanEdges?: boolean;
}

const MAX_CUTOUT_WIDTH = 520;
const MAX_CUTOUT_HEIGHT = 360;

function supportsWebGpu(): boolean {
  return typeof navigator !== "undefined" && "gpu" in navigator;
}

/**
 * Check if an RGBA ImageData canvas actually has transparent corners/margins.
 */
function hasTransparentMargins(data: Uint8ClampedArray, w: number, h: number): boolean {
  const sample = [
    data[3],
    data[(w - 1) * 4 + 3],
    data[((h - 1) * w) * 4 + 3],
    data[((h - 1) * w + (w - 1)) * 4 + 3],
  ];
  return sample.filter((a) => a < 30).length >= 2;
}

/**
 * Clean up faint dust pixels and soften bright white halo fringing along semi-transparent edges.
 */
function cleanCutoutAlphaInPlace(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  if (!hasTransparentMargins(d, w, h)) {
    return;
  }

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a === 0) continue;

    // Strip invisible/dust AI spillover pixels
    if (a < 18) {
      d[i + 3] = 0;
      continue;
    }

    // Softly de-fringe bright semi-transparent halo pixels around edges (tires, mirrors, roof)
    if (a < 210) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      if (luma > 205) {
        // Fade bright white background bleed significantly
        d[i + 3] = Math.round(a * 0.58);
        d[i] = Math.round(r * 0.86);
        d[i + 1] = Math.round(g * 0.86);
        d[i + 2] = Math.round(b * 0.86);
      } else if (a < 90) {
        d[i + 3] = Math.round(a * 0.78);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

interface TireContact {
  centerX: number;
  halfWidth: number;
  bottomY: number;
  /** 0..1 proximity weight (1 = lowest/closest wheel in frame, 0 = higher/farther wheel) */
  depthWeight: number;
}

/**
 * Compute per-column lowest opaque pixel (alpha > 110) with small gap bridging.
 * Gives the true ground-contact silhouette for ANY camera angle (side, 3/4 left, 3/4 right, front, rear).
 */
function extractBottomProfile(data: Uint8ClampedArray, w: number, h: number): Int32Array {
  const profile = new Int32Array(w).fill(-1);
  for (let x = 0; x < w; x += 1) {
    for (let y = h - 1; y >= 0; y -= 1) {
      if (data[(y * w + x) * 4 + 3] > 110) {
        profile[x] = y;
        break;
      }
    }
  }
  return profile;
}

/**
 * Detect every individual tire/wheel ground-contact point along the bottom silhouette
 * (handles 2, 3, or 4 visible tires at different Y depths — e.g. 3/4 perspective SUVs/jeeps/cars/bikes).
 */
function detectGroundContacts(
  data: Uint8ClampedArray,
  w: number,
  h: number
): TireContact[] {
  const profile = extractBottomProfile(data, w, h);

  let maxY = -1;
  let allMinX = w;
  let allMaxX = -1;
  for (let x = 0; x < w; x += 1) {
    const py = profile[x];
    if (py >= 0) {
      if (py > maxY) maxY = py;
      if (x < allMinX) allMinX = x;
      if (x > allMaxX) allMaxX = x;
    }
  }

  if (maxY < 0 || allMaxX <= allMinX) {
    return [
      {
        centerX: w / 2,
        halfWidth: Math.max(24, w * 0.32),
        bottomY: h - 1,
        depthWeight: 1,
      },
    ];
  }

  // Only consider lower ~30% of the vehicle as potential ground-touching wheels
  const minEligibleY = Math.round(maxY - h * 0.30);
  const windowR = Math.max(8, Math.round(w * 0.06));
  const rawPeaks: Array<{ x: number; y: number }> = [];

  for (let x = allMinX; x <= allMaxX; x += 1) {
    const py = profile[x];
    if (py < minEligibleY) continue;

    let isMax = true;
    const x0 = Math.max(allMinX, x - windowR);
    const x1 = Math.min(allMaxX, x + windowR);
    for (let nx = x0; nx <= x1; nx += 1) {
      if (profile[nx] > py) {
        isMax = false;
        break;
      }
    }
    if (!isMax) continue;

    // Group flat plateaus around the same peak Y
    const last = rawPeaks[rawPeaks.length - 1];
    if (last && x - last.x <= Math.max(6, Math.round(w * 0.04)) && Math.abs(py - last.y) <= 2) {
      last.x = Math.round((last.x + x) / 2);
      last.y = Math.max(last.y, py);
    } else {
      rawPeaks.push({ x, y: py });
    }
  }

  // Merge peaks that are too close horizontally (belongs to the same wide tire)
  const minSep = Math.max(18, Math.round(w * 0.095));
  const merged: Array<{ x: number; y: number }> = [];
  for (const p of rawPeaks) {
    const prev = merged[merged.length - 1];
    if (prev && p.x - prev.x < minSep) {
      if (p.y > prev.y) {
        merged[merged.length - 1] = p;
      }
    } else {
      merged.push(p);
    }
  }

  // Keep up to 4 strongest wheel peaks sorted left-to-right
  const topPeaks = merged
    .sort((a, b) => b.y - a.y)
    .slice(0, 4)
    .sort((a, b) => a.x - b.x);

  if (topPeaks.length === 0) {
    return [
      {
        centerX: (allMinX + allMaxX) / 2,
        halfWidth: Math.max(26, (allMaxX - allMinX) * 0.48),
        bottomY: maxY,
        depthWeight: 1,
      },
    ];
  }

  const minPeakY = Math.min(...topPeaks.map((p) => p.y));
  const peakSpan = Math.max(1, maxY - minPeakY);
  const footTol = Math.max(6, Math.round(h * 0.045));

  return topPeaks.map((p) => {
    let lx = p.x;
    let rx = p.x;
    while (lx > allMinX && profile[lx - 1] >= p.y - footTol) lx -= 1;
    while (rx < allMaxX && profile[rx + 1] >= p.y - footTol) rx += 1;

    const footW = Math.max(18, rx - lx);
    const maxAllowedHalfW = w * 0.24;
    const halfWidth = Math.min(maxAllowedHalfW, Math.max(14, footW * 0.72));
    const depthWeight = peakSpan <= 2 ? 1 : 0.62 + 0.38 * ((p.y - minPeakY) / peakSpan);

    return {
      centerX: (lx + rx) / 2,
      halfWidth,
      bottomY: p.y,
      depthWeight,
    };
  });
}

/**
 * Draw a soft, realistic studio elliptical gradient shadow (supports perspective rotation angle).
 */
function drawSoftEllipseShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  peakAlpha: number,
  rotationRad = 0
): void {
  if (rx <= 0 || ry <= 0 || peakAlpha <= 0) return;
  ctx.save();
  ctx.translate(cx, cy);
  if (rotationRad !== 0) {
    ctx.rotate(rotationRad);
  }
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, rx * 0.04, 0, 0, rx);
  grad.addColorStop(0, `rgba(10, 12, 16, ${peakAlpha.toFixed(3)})`);
  grad.addColorStop(0.5, `rgba(12, 14, 18, ${(peakAlpha * 0.45).toFixed(3)})`);
  grad.addColorStop(1, "rgba(12, 14, 18, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a perspective-aligned, multi-tire studio ground shadow that hugs the vehicle's actual
 * wheel contact points across ANY camera angle (side, 3/4 left, 3/4 right, front, rear).
 */
function drawPerspectiveGroundShadow(
  ctx: CanvasRenderingContext2D,
  contacts: TireContact[],
  padX: number,
  vehW: number,
  vehH: number,
  outH: number
): void {
  if (contacts.length === 0) return;

  // 1. Perspective-aligned ambient underbody shadow connecting the outermost wheel bases
  const first = contacts[0];
  const last = contacts[contacts.length - 1];
  const dx = last.centerX - first.centerX;
  const dy = last.bottomY - first.bottomY;
  // Clamp tilt to natural perspective range (±16°) so extreme outliers never skew wildly
  const rawAngle = contacts.length >= 2 && Math.abs(dx) > vehW * 0.15 ? Math.atan2(dy, dx) : 0;
  const angle = Math.max(-0.28, Math.min(0.28, rawAngle));

  let sumX = 0;
  let sumY = 0;
  for (const c of contacts) {
    sumX += c.centerX;
    sumY += c.bottomY;
  }
  const avgX = padX + sumX / contacts.length;
  const avgY = sumY / contacts.length;
  const spanW =
    contacts.length >= 2
      ? Math.hypot(dx, dy) + (first.halfWidth + last.halfWidth) * 0.72
      : Math.max(vehW * 0.62, first.halfWidth * 2.1);

  const chassisRx = Math.min(vehW * 0.54, spanW * 0.56);
  const chassisRy = Math.max(9, vehH * 0.052);

  // Subtle wide ambient floor shadow aligned to the exact 3/4 perspective baseline
  drawSoftEllipseShadow(
    ctx,
    avgX,
    Math.min(outH - chassisRy * 0.5, avgY + 1),
    chassisRx,
    chassisRy,
    0.20,
    angle
  );

  // 2. Soft bridge shadow between consecutive tire pairs (fills under-chassis gap cleanly)
  for (let i = 0; i < contacts.length - 1; i += 1) {
    const a = contacts[i];
    const b = contacts[i + 1];
    const segDx = b.centerX - a.centerX;
    const segDy = b.bottomY - a.bottomY;
    const segAngle = Math.max(-0.32, Math.min(0.32, Math.atan2(segDy, segDx)));
    const segDist = Math.hypot(segDx, segDy);
    drawSoftEllipseShadow(
      ctx,
      padX + (a.centerX + b.centerX) / 2,
      Math.min(outH - 5, (a.bottomY + b.bottomY) / 2),
      Math.max(18, segDist * 0.55),
      Math.max(6, vehH * 0.032),
      0.16,
      segAngle
    );
  }

  // 3. Per-tire soft falloff + crisp tight contact AO tucked RIGHT at every visible rubber base (zero gap!)
  for (const c of contacts) {
    const cx = padX + c.centerX;
    const contactY = Math.min(outH - 2, c.bottomY - 1);

    // Outer soft tire shadow (slightly scaled by camera depth weight)
    drawSoftEllipseShadow(
      ctx,
      cx,
      contactY + 2,
      c.halfWidth * (1.12 + 0.14 * c.depthWeight),
      Math.max(6, vehH * (0.028 + 0.01 * c.depthWeight)),
      0.24 + 0.10 * c.depthWeight,
      angle * 0.45
    );

    // Tight dark contact ambient occlusion right where tire meets floor
    drawSoftEllipseShadow(
      ctx,
      cx,
      contactY,
      c.halfWidth * 0.78,
      Math.max(3, vehH * 0.014),
      0.34 + 0.16 * c.depthWeight,
      angle * 0.3
    );
  }
}

/**
 * Trim empty transparent margins, optionally clean edge halos & draw a natural 2-layer ground shadow,
 * downscale crisply to max 520×360, and export as transparent WebP.
 */
export async function optimizeCutoutBlobToCompactWebp(
  input: Blob,
  filenameSlug = "vehicle",
  options?: Pick<CutoutOptions, "addGroundShadow" | "cleanEdges">
): Promise<File> {
  const safeName = filenameSlug.toLowerCase().replace(/[^a-z0-9-]+/g, "-") || "vehicle";
  if (typeof window === "undefined") {
    return new File([input], `${safeName}.png`, { type: input.type || "image/png" });
  }

  const addShadow = options?.addGroundShadow ?? false;
  const cleanEdges = options?.cleanEdges ?? false;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(input);

    img.onload = () => {
      try {
        const sw = img.naturalWidth || img.width;
        const sh = img.naturalHeight || img.height;

        // Draw to scratch canvas to find tight opaque bounding box (trim empty margins)
        const scanCanvas = document.createElement("canvas");
        const scanScale = Math.min(1, 640 / Math.max(sw, sh, 1));
        const cw = Math.max(1, Math.round(sw * scanScale));
        const ch = Math.max(1, Math.round(sh * scanScale));
        scanCanvas.width = cw;
        scanCanvas.height = ch;
        const sctx = scanCanvas.getContext("2d");

        let minX = 0;
        let minY = 0;
        let maxX = sw - 1;
        let maxY = sh - 1;
        let isTransparentCutout = false;

        if (sctx) {
          sctx.drawImage(img, 0, 0, cw, ch);
          const data = sctx.getImageData(0, 0, cw, ch).data;
          isTransparentCutout = hasTransparentMargins(data, cw, ch);

          let tx0 = cw;
          let ty0 = ch;
          let tx1 = 0;
          let ty1 = 0;
          let found = false;

          for (let y = 0; y < ch; y += 1) {
            for (let x = 0; x < cw; x += 1) {
              const alpha = data[(y * cw + x) * 4 + 3];
              if (alpha > 18) {
                if (x < tx0) tx0 = x;
                if (y < ty0) ty0 = y;
                if (x > tx1) tx1 = x;
                if (y > ty1) ty1 = y;
                found = true;
              }
            }
          }

          if (found && tx1 > tx0 && ty1 > ty0) {
            const pad = 4;
            minX = Math.max(0, Math.floor((tx0 - pad) / scanScale));
            minY = Math.max(0, Math.floor((ty0 - pad) / scanScale));
            maxX = Math.min(sw - 1, Math.ceil((tx1 + pad) / scanScale));
            maxY = Math.min(sh - 1, Math.ceil((ty1 + pad) / scanScale));
          }
        }

        const cropW = Math.max(1, maxX - minX + 1);
        const cropH = Math.max(1, maxY - minY + 1);

        // Reserve breathing room beneath & beside the vehicle when adding a soft ground shadow
        const shouldDrawShadow = addShadow && isTransparentCutout;
        const padXRatio = shouldDrawShadow ? 0.045 : 0;
        const padBottomRatio = shouldDrawShadow ? 0.065 : 0;

        const targetMaxW = MAX_CUTOUT_WIDTH;
        const targetMaxH = MAX_CUTOUT_HEIGHT;
        const effectiveMaxW = targetMaxW / (1 + padXRatio * 2);
        const effectiveMaxH = targetMaxH / (1 + padBottomRatio);

        const outScale = Math.min(1, effectiveMaxW / cropW, effectiveMaxH / cropH);
        const vehW = Math.max(1, Math.round(cropW * outScale));
        const vehH = Math.max(1, Math.round(cropH * outScale));

        const padX = shouldDrawShadow ? Math.round(vehW * padXRatio) : 0;
        const padBottom = shouldDrawShadow ? Math.max(12, Math.round(vehH * padBottomRatio)) : 0;

        const outW = vehW + padX * 2;
        const outH = vehH + padBottom;

        // First render the trimmed vehicle into its own crisp buffer
        const vehCanvas = document.createElement("canvas");
        vehCanvas.width = vehW;
        vehCanvas.height = vehH;
        const vctx = vehCanvas.getContext("2d");
        if (!vctx) {
          resolve(new File([input], `${safeName}.png`, { type: "image/png" }));
          return;
        }
        vctx.imageSmoothingEnabled = true;
        vctx.imageSmoothingQuality = "high";
        vctx.drawImage(img, minX, minY, cropW, cropH, 0, 0, vehW, vehH);

        if (cleanEdges && isTransparentCutout) {
          cleanCutoutAlphaInPlace(vctx, vehW, vehH);
        }

        // Compose final canvas: Layer 1 ambient shadow -> Layer 2 tire contact shadows -> Vehicle cutout
        const outCanvas = document.createElement("canvas");
        outCanvas.width = outW;
        outCanvas.height = outH;
        const octx = outCanvas.getContext("2d");
        if (!octx) {
          resolve(new File([input], `${safeName}.png`, { type: "image/png" }));
          return;
        }

        if (shouldDrawShadow) {
          const vData = vctx.getImageData(0, 0, vehW, vehH).data;
          const contacts = detectGroundContacts(vData, vehW, vehH);
          drawPerspectiveGroundShadow(octx, contacts, padX, vehW, vehH, outH);
        }

        octx.drawImage(vehCanvas, padX, 0);

        outCanvas.toBlob(
          (webpBlob) => {
            if (webpBlob && webpBlob.size > 0) {
              resolve(new File([webpBlob], `${safeName}.webp`, { type: "image/webp" }));
            } else {
              outCanvas.toBlob(
                (pngBlob) => {
                  resolve(
                    new File([pngBlob || input], `${safeName}.png`, { type: "image/png" })
                  );
                },
                "image/png"
              );
            }
          },
          "image/webp",
          0.9
        );
      } catch {
        resolve(new File([input], `${safeName}.png`, { type: "image/png" }));
      } finally {
        URL.revokeObjectURL(url);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(new File([input], `${safeName}.png`, { type: "image/png" }));
    };

    img.src = url;
  });
}

/**
 * Run raw AI background removal (returns the raw transparent PNG blob before trimming/shadowing),
 * using WebGPU automatically when available on the user's device (0% server load!) with safe CPU fallback.
 */
export async function runRawAiBackgroundRemoval(
  input: Blob | File,
  onProgress?: (progress: BgRemovalProgress) => void,
  quality: "balanced" | "hq" = "balanced"
): Promise<Blob> {
  onProgress?.({
    stage: quality === "hq" ? "Loading HQ AI cutout model..." : "Loading AI cutout model...",
    percent: 8,
  });
  const { removeBackground } = await import("@imgly/background-removal");

  const modelName = quality === "hq" ? "isnet" : "isnet_fp16";
  const preferredDevice: "gpu" | "cpu" = supportsWebGpu() ? "gpu" : "cpu";

  const progressCb = (key: string, current: number, total: number) => {
    if (!total) return;
    const ratio = Math.min(1, Math.max(0, current / total));
    if (key.includes("fetch")) {
      onProgress?.({
        stage:
          quality === "hq"
            ? "Downloading HQ AI model (one-time)..."
            : "Downloading AI model (one-time)...",
        percent: Math.round(10 + ratio * 45),
      });
    } else {
      onProgress?.({
        stage:
          preferredDevice === "gpu"
            ? "Removing background (GPU)..."
            : "Removing background with AI...",
        percent: Math.round(55 + ratio * 38),
      });
    }
  };

  try {
    return await removeBackground(input, {
      model: modelName,
      device: preferredDevice,
      output: { format: "image/png", quality: 0.95 },
      progress: progressCb,
    });
  } catch (gpuErr) {
    if (preferredDevice === "gpu") {
      console.warn("WebGPU bg-removal failed, falling back to CPU WASM:", gpuErr);
      return await removeBackground(input, {
        model: modelName,
        device: "cpu",
        output: { format: "image/png", quality: 0.95 },
        progress: progressCb,
      });
    }
    throw gpuErr;
  }
}

export async function removeVehicleBackground(
  input: Blob | File,
  filenameSlug = "vehicle",
  onProgress?: (progress: BgRemovalProgress) => void,
  options?: CutoutOptions
): Promise<File> {
  const pngBlob = await runRawAiBackgroundRemoval(
    input,
    onProgress,
    options?.quality ?? "balanced"
  );

  onProgress?.({ stage: "Cleaning edges & adding shadow...", percent: 96 });
  return optimizeCutoutBlobToCompactWebp(pngBlob, filenameSlug, {
    addGroundShadow: options?.addGroundShadow ?? true,
    cleanEdges: options?.cleanEdges ?? true,
  });
}
