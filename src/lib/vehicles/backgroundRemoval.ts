/**
 * Browser-side AI Background Removal powered by `@imgly/background-removal` (₹0 cost forever),
 * followed by automatic transparent-border trimming, crisp 520px max-width downscaling (2x-3x Retina
 * for card/hero display), and transparent WebP compression (~20–60 KB with zero visible quality loss).
 */
export interface BgRemovalProgress {
  stage: string;
  percent: number;
}

const MAX_CUTOUT_WIDTH = 520;
const MAX_CUTOUT_HEIGHT = 360;

/**
 * Trim empty transparent margins, downscale crisply to max 520×360, and export as transparent WebP.
 */
export async function optimizeCutoutBlobToCompactWebp(
  input: Blob,
  filenameSlug = "vehicle"
): Promise<File> {
  const safeName = filenameSlug.toLowerCase().replace(/[^a-z0-9-]+/g, "-") || "vehicle";
  if (typeof window === "undefined") {
    return new File([input], `${safeName}.png`, { type: input.type || "image/png" });
  }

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

        if (sctx) {
          sctx.drawImage(img, 0, 0, cw, ch);
          const data = sctx.getImageData(0, 0, cw, ch).data;
          let tx0 = cw;
          let ty0 = ch;
          let tx1 = 0;
          let ty1 = 0;
          let found = false;

          for (let y = 0; y < ch; y += 1) {
            for (let x = 0; x < cw; x += 1) {
              const alpha = data[(y * cw + x) * 4 + 3];
              if (alpha > 16) {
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
        const outScale = Math.min(1, MAX_CUTOUT_WIDTH / cropW, MAX_CUTOUT_HEIGHT / cropH);
        const outW = Math.max(1, Math.round(cropW * outScale));
        const outH = Math.max(1, Math.round(cropH * outScale));

        const outCanvas = document.createElement("canvas");
        outCanvas.width = outW;
        outCanvas.height = outH;
        const octx = outCanvas.getContext("2d");
        if (!octx) {
          resolve(new File([input], `${safeName}.png`, { type: "image/png" }));
          return;
        }
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = "high";
        octx.drawImage(img, minX, minY, cropW, cropH, 0, 0, outW, outH);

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
          0.88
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

export async function removeVehicleBackground(
  input: Blob | File,
  filenameSlug = "vehicle",
  onProgress?: (progress: BgRemovalProgress) => void
): Promise<File> {
  onProgress?.({ stage: "Loading AI cutout model...", percent: 8 });
  const { removeBackground } = await import("@imgly/background-removal");

  const pngBlob = await removeBackground(input, {
    output: {
      format: "image/png",
      quality: 0.9,
    },
    progress: (key: string, current: number, total: number) => {
      if (!total) return;
      const ratio = Math.min(1, Math.max(0, current / total));
      if (key.includes("fetch")) {
        onProgress?.({
          stage: "Downloading AI model (one-time)...",
          percent: Math.round(10 + ratio * 45),
        });
      } else {
        onProgress?.({
          stage: "Removing background with AI...",
          percent: Math.round(55 + ratio * 38),
        });
      }
    },
  });

  onProgress?.({ stage: "Optimizing compact WebP...", percent: 96 });
  return optimizeCutoutBlobToCompactWebp(pngBlob, filenameSlug);
}
