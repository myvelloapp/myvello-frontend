/**
 * Dynamic EMI-style thumbnail background generator powered by OKLCH perceptual color space:
 * Extracts the vehicle's true painted-body hue (ignoring transparent ground shadows, edge halos,
 * black rubber tires, and window sky glare) and converts it into a crisp, uniform pastel surface
 * matching Material You tonal rules (L ≈ 0.915, controlled chroma C).
 */
export interface VehicleGradientStyle {
  background: string;
  borderColor: string;
  tint: string | null;
}

function darkenHex(hex: string, factor = 0.90): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#F5D5DC";
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function isValidHex(hex?: string | null): hex is string {
  return Boolean(hex && /^#[0-9A-Fa-f]{6}$/.test(hex.trim()));
}

export function buildVehicleThumbnailGradient(
  dominantTint?: string | null,
  hasConvertedImage = false
): VehicleGradientStyle {
  // Strictly wait until the cutout image exists AND carries a pixel-extracted hex tint
  if (hasConvertedImage && isValidHex(dominantTint)) {
    const tint = dominantTint.trim();
    return {
      tint,
      background: `linear-gradient(180deg, #FFFFFF 0%, #FFFFFF 22%, ${tint} 100%)`,
      borderColor: darkenHex(tint, 0.9),
    };
  }

  return {
    tint: null,
    background: "linear-gradient(180deg, #FFFFFF 0%, #FDF6F7 100%)",
    borderColor: "#F5D5DC",
  };
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function rgbToOklch(r8: number, g8: number, b8: number): { L: number; C: number; h: number } {
  const r = srgbToLinear(r8 / 255);
  const g = srgbToLinear(g8 / 255);
  const b = srgbToLinear(b8 / 255);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.hypot(a, bb);
  let h = (Math.atan2(bb, a) * 180) / Math.PI;
  if (h < 0) h += 360;

  return { L, C, h };
}

function oklchToLinearRgb(L: number, C: number, hDeg: number): [number, number, number] {
  const rad = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const bb = C * Math.sin(rad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * bb;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * bb;
  const s_ = L - 0.0894841775 * a - 1.291485548 * bb;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return [r, g, b];
}

function oklchToHex(L: number, C: number, hDeg: number): string {
  // Gamut-fit chroma cleanly so hues never clip/shift
  let c = Math.max(0, C);
  let rgb = oklchToLinearRgb(L, c, hDeg);
  let steps = 0;
  while (
    c > 0.001 &&
    steps < 14 &&
    (rgb[0] < 0 || rgb[0] > 1 || rgb[1] < 0 || rgb[1] > 1 || rgb[2] < 0 || rgb[2] > 1)
  ) {
    c *= 0.88;
    rgb = oklchToLinearRgb(L, c, hDeg);
    steps += 1;
  }

  const toByte = (v: number) =>
    Math.max(0, Math.min(255, Math.round(linearToSrgb(Math.max(0, Math.min(1, v))) * 255)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();

  return `#${toByte(rgb[0])}${toByte(rgb[1])}${toByte(rgb[2])}`;
}

function hueHintFromColorName(color?: string | null): number | null {
  const c = (color || "").toLowerCase().trim();
  if (!c) return null;
  if (/\b(maroon|burgundy|garnet|wine)\b/.test(c)) return 14;
  if (/\b(red|crimson|scarlet|ruby|cherry|fiery|flame)\b/.test(c)) return 26;
  if (/\b(orange|tangerine|coral|saffron|papaya)\b/.test(c)) return 46;
  if (/\b(brown|bronze|copper|mocha|espresso|chocolate|magma)\b/.test(c)) return 58;
  if (/\b(gold|golden|yellow|mustard|amber)\b/.test(c)) return 88;
  if (/\b(green|olive|emerald|forest|mint|sage)\b/.test(c)) return 152;
  if (/\b(teal|aqua|cyan|turquoise)\b/.test(c)) return 195;
  if (/\b(blue|navy|cobalt|sapphire|indigo|azure|nexa)\b/.test(c)) return 255;
  if (/\b(purple|violet|plum|lavender|magenta)\b/.test(c)) return 305;
  return null;
}

/**
 * Check whether an RGBA canvas buffer actually has transparent corners
 * (proving background removal / cutout has already occurred).
 */
function hasTransparentCutoutCorners(data: Uint8ClampedArray, w: number, h: number): boolean {
  if (w < 4 || h < 4) return false;
  const corners = [
    data[3],
    data[(w - 1) * 4 + 3],
    data[((h - 1) * w) * 4 + 3],
    data[((h - 1) * w + (w - 1)) * 4 + 3],
  ];
  return corners.filter((a) => a < 40).length >= 2;
}

/**
 * Client-side OKLCH pastel tint extractor mirroring backend `VehicleImageCatalogService::extractPastelTintHexFromFile`
 * and Mobile `vehicle_tint_extractor.dart`.
 *
 * STRICT POST-CUTOUT RULE:
 *  - Only extracts a color gradient from transparent cutout images (after background removal).
 *  - Returns `null` for uncut/opaque photos so walls, roads, or sky never pollute the card gradient.
 *  - Erodes 2px inward from transparency so ground shadows & edge halos are completely excluded.
 */
export async function extractPastelTintHexFromBlob(
  blob: Blob,
  fallbackColor?: string | null
): Promise<string | null> {
  if (typeof document === "undefined") return null;

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image load failed"));
      el.src = objectUrl;
    });

    const maxSide = 140;
    const scale = Math.min(1, maxSide / Math.max(1, img.width, img.height));
    const w = Math.max(8, Math.round(img.width * scale));
    const h = Math.max(8, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    // STRICT POST-CUTOUT GUARD: Never derive gradient tint from an uncut background!
    if (!hasTransparentCutoutCorners(data, w, h)) {
      return null;
    }

    const BINS = 36; // 10° precision per bin
    const bins = Array.from({ length: BINS }, () => ({
      weight: 0,
      chromaSum: 0,
      sinSum: 0,
      cosSum: 0,
    }));

    let totalBodyWeight = 0;
    let totalColoredWeight = 0;
    let lumSum = 0;
    let lumWeight = 0;

    for (let y = 2; y < h - 2; y += 1) {
      const yRatio = y / h;
      // Focus strongly on painted doors/tank/hood/fenders (26%–74%), de-emphasize roof glare & tires
      const vWeight =
        yRatio >= 0.26 && yRatio <= 0.74 ? 2.6 : yRatio >= 0.14 && yRatio < 0.26 ? 0.75 : 0.22;

      for (let x = 2; x < w - 2; x += 1) {
        const i = (y * w + x) * 4;
        const a = data[i + 3];
        // Strictly ignore transparent BG, edge halos, and soft ground shadows
        if (a < 245) continue;

        // Eroded 2px interior check: reject boundary fringe so no residual BG tint bleeds in
        if (
          data[((y - 2) * w + x) * 4 + 3] < 240 ||
          data[((y + 2) * w + x) * 4 + 3] < 240 ||
          data[(y * w + (x - 2)) * 4 + 3] < 240 ||
          data[(y * w + (x + 2)) * 4 + 3] < 240
        ) {
          continue;
        }

        const xRatio = x / w;
        const hWeight = xRatio >= 0.14 && xRatio <= 0.86 ? 1.35 : 0.65;
        const bodyWeight = vWeight * hWeight;

        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const { L, C, h: hue } = rgbToOklch(r, g, b);

        lumSum += L * bodyWeight;
        lumWeight += bodyWeight;

        // Ignore deep black rubber/undercarriage and blown-out white specular highlights
        if (L < 0.14 || (L > 0.95 && C < 0.028)) {
          continue;
        }

        // Ignore pale blue/cyan sky reflection on upper windshields
        if (yRatio < 0.42 && L > 0.70 && C < 0.055 && hue >= 190 && hue <= 245) {
          continue;
        }

        totalBodyWeight += bodyWeight;

        // Capture both vivid paints AND deep dark/metallic paints (forest green, navy, maroon)
        const relChroma = C / Math.max(0.18, L);
        const isDarkMetallic = C >= 0.022 && L >= 0.16 && L <= 0.50 && relChroma >= 0.062;
        const isVividPaint = C >= 0.036 && L <= 0.92;

        if (isVividPaint || isDarkMetallic) {
          const bin = Math.floor(hue / 10) % BINS;
          const strength = isVividPaint ? Math.min(0.30, C) * 5.2 : relChroma * 2.0;
          const weightVal = bodyWeight * (0.65 + strength);
          const rad = (hue * Math.PI) / 180;
          bins[bin].weight += weightVal;
          bins[bin].chromaSum += C * weightVal;
          bins[bin].sinSum += Math.sin(rad) * weightVal;
          bins[bin].cosSum += Math.cos(rad) * weightVal;
          totalColoredWeight += bodyWeight;
        }
      }
    }

    if (lumWeight === 0) return null;

    // Pick strongest 30° arc (winning bin ± 1 neighbor)
    let bestBin = 0;
    let bestArcWeight = 0;
    for (let i = 0; i < BINS; i += 1) {
      const prev = (i + BINS - 1) % BINS;
      const next = (i + 1) % BINS;
      const arcW = bins[prev].weight + bins[i].weight + bins[next].weight;
      if (arcW > bestArcWeight) {
        bestArcWeight = arcW;
        bestBin = i;
      }
    }

    const prevB = (bestBin + BINS - 1) % BINS;
    const nextB = (bestBin + 1) % BINS;
    const arcIndices = [prevB, bestBin, nextB];
    const totalBinWeighted = bins.reduce((acc, b) => acc + b.weight, 0);
    const coloredShare = totalBodyWeight > 0 ? totalColoredWeight / totalBodyWeight : 0;
    const dominance = totalBinWeighted > 0 ? bestArcWeight / totalBinWeighted : 0;

    if (coloredShare >= 0.035 && dominance >= 0.30 && bestArcWeight > 0) {
      let sinS = 0;
      let cosS = 0;
      let cSum = 0;
      let wSum = 0;
      for (const idx of arcIndices) {
        sinS += bins[idx].sinSum;
        cosS += bins[idx].cosSum;
        cSum += bins[idx].chromaSum;
        wSum += bins[idx].weight;
      }
      let avgH = (Math.atan2(sinS, cosS) * 180) / Math.PI;
      if (avgH < 0) avgH += 360;
      const avgC = cSum / wSum;
      const targetL = avgH >= 70 && avgH <= 195 ? 0.922 : 0.910;
      const targetC = Math.max(0.046, Math.min(0.076, 0.038 + avgC * 0.28));
      return oklchToHex(targetL, targetC, avgH);
    }

    // Strictly derive from actual cutout pixels (never let stale RC text tint a different photo)
    void fallbackColor;

    // True neutral pastel matching actual vehicle brightness (no fake baby-blue cast!)
    const avgL = lumSum / lumWeight;
    if (avgL >= 0.78) return "#EEF0F3"; // White / Pearl
    if (avgL >= 0.56) return "#E9ECEF"; // Silver
    if (avgL >= 0.36) return "#E4E7EB"; // Mid Grey
    return "#DEE1E6"; // Black / Dark Charcoal
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export type DetectedBaseColor =
  | "red"
  | "maroon"
  | "orange"
  | "yellow"
  | "green"
  | "teal"
  | "blue"
  | "purple"
  | "brown"
  | "white"
  | "silver"
  | "grey"
  | "black";

function normalizeRcColorFamily(raw?: string | null): DetectedBaseColor | null {
  const c = (raw || "").toLowerCase().trim();
  if (!c) return null;
  if (/\b(maroon|burgundy|garnet|wine)\b/.test(c)) return "maroon";
  if (/\b(red|crimson|scarlet|ruby|cherry|fiery|flame|blazing|vermilion)\b/.test(c)) return "red";
  if (/\b(orange|tangerine|coral|saffron|papaya|terracotta)\b/.test(c)) return "orange";
  if (/\b(brown|bronze|copper|mocha|espresso|chocolate|magma|cocoa|coffee)\b/.test(c)) return "brown";
  if (/\b(yellow|gold|golden|mustard|amber|lemon|sunburst|champagne|beige|cream|sand)\b/.test(c)) return "yellow";
  if (/\b(teal|aqua|cyan|turquoise)\b/.test(c)) return "teal";
  if (/\b(green|olive|emerald|forest|mint|sage|lime|foliage)\b/.test(c)) return "green";
  if (/\b(blue|navy|cobalt|sapphire|indigo|azure|nexa|starry|ocean)\b/.test(c)) return "blue";
  if (/\b(purple|violet|plum|lavender|magenta|pink)\b/.test(c)) return "purple";
  if (/\b(white|pearl|ivory|glacier|arctic|polar|frost|snow|alabaster)\b/.test(c)) return "white";
  if (/\b(silver|metallic silver|sleek silver|splendid silver|moonlight|platinum|alloy)\b/.test(c)) return "silver";
  if (/\b(grey|gray|graphite|titanium|gunmetal|granite|ash|slate|meteor|steel|charcoal)\b/.test(c)) return "grey";
  if (/\b(black|ebony|obsidian|midnight|jet|stealth|phantom|matte black|panther)\b/.test(c)) return "black";
  return null;
}

const COMPATIBLE_COLOR_FAMILIES: Record<DetectedBaseColor, ReadonlyArray<DetectedBaseColor>> = {
  red: ["red", "maroon", "orange"],
  maroon: ["maroon", "red", "brown", "purple"],
  orange: ["orange", "red", "brown", "yellow"],
  brown: ["brown", "orange", "maroon", "yellow"],
  yellow: ["yellow", "orange", "brown"],
  green: ["green", "teal"],
  teal: ["teal", "blue", "green"],
  blue: ["blue", "teal"],
  purple: ["purple", "maroon", "blue"],
  white: ["white", "silver"],
  silver: ["silver", "white", "grey"],
  grey: ["grey", "silver", "black"],
  black: ["black", "grey"],
};

/**
 * Strict color match check: returns true ONLY when the cutout's real pixel color
 * genuinely matches the vehicle's RC color family (prevents public catalog poisoning).
 */
export function doesDetectedColorMatchTarget(
  detected: DetectedBaseColor | null,
  targetColor?: string | null
): boolean {
  if (!detected) return false;
  const target = normalizeRcColorFamily(targetColor);
  if (!target) return false;
  return COMPATIBLE_COLOR_FAMILIES[detected].includes(target);
}

/**
 * Detect the real painted-body base color family directly from a cutout image Blob
 * using interior OKLCH pixel clustering (₹0, 0ms, offline).
 */
export async function detectVehicleBaseColorFromBlob(
  blob: Blob
): Promise<DetectedBaseColor | null> {
  if (typeof document === "undefined") return null;

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image load failed"));
      el.src = objectUrl;
    });

    const grid = 80;
    const canvas = document.createElement("canvas");
    canvas.width = grid;
    canvas.height = grid;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    ctx.clearRect(0, 0, grid, grid);
    ctx.drawImage(img, 0, 0, grid, grid);
    const data = ctx.getImageData(0, 0, grid, grid).data;

    const corners = [
      data[3],
      data[(grid - 1) * 4 + 3],
      data[((grid - 1) * grid) * 4 + 3],
      data[((grid - 1) * grid + (grid - 1)) * 4 + 3],
    ];
    const hasAlpha = corners.filter((a) => a < 40).length >= 2;

    const BINS = 36;
    const bins = Array.from({ length: BINS }, () => ({
      weight: 0,
      sinSum: 0,
      cosSum: 0,
      lSum: 0,
    }));

    let totalBodyWeight = 0;
    let totalColoredWeight = 0;
    let lumSum = 0;
    let lumWeight = 0;

    for (let y = 2; y < grid - 2; y += 1) {
      const yRatio = y / grid;
      const vWeight =
        yRatio >= 0.26 && yRatio <= 0.74 ? 2.6 : yRatio >= 0.14 && yRatio < 0.26 ? 0.75 : 0.22;

      for (let x = 2; x < grid - 2; x += 1) {
        const i = (y * grid + x) * 4;
        if (data[i + 3] < 240) continue;
        if (hasAlpha) {
          if (
            data[((y - 2) * grid + x) * 4 + 3] < 230 ||
            data[((y + 2) * grid + x) * 4 + 3] < 230 ||
            data[(y * grid + (x - 2)) * 4 + 3] < 230 ||
            data[(y * grid + (x + 2)) * 4 + 3] < 230
          ) {
            continue;
          }
        }

        const xRatio = x / grid;
        const bodyWeight = vWeight * (xRatio >= 0.14 && xRatio <= 0.86 ? 1.35 : 0.65);
        const { L, C, h } = rgbToOklch(data[i], data[i + 1], data[i + 2]);

        lumSum += L * bodyWeight;
        lumWeight += bodyWeight;

        if (L < 0.14 || (L > 0.95 && C < 0.028)) continue;
        if (yRatio < 0.42 && L > 0.70 && C < 0.055 && h >= 190 && h <= 245) continue;

        totalBodyWeight += bodyWeight;
        const relChroma = C / Math.max(0.18, L);
        const isDarkMetallic = C >= 0.022 && L >= 0.16 && L <= 0.50 && relChroma >= 0.062;
        const isVividPaint = C >= 0.036 && L <= 0.92;

        if (isVividPaint || isDarkMetallic) {
          const bin = Math.floor(h / 10) % BINS;
          const strength = isVividPaint ? Math.min(0.30, C) * 5.2 : relChroma * 2.0;
          const w = bodyWeight * (0.65 + strength);
          const rad = (h * Math.PI) / 180;
          bins[bin].weight += w;
          bins[bin].sinSum += Math.sin(rad) * w;
          bins[bin].cosSum += Math.cos(rad) * w;
          bins[bin].lSum += L * w;
          totalColoredWeight += bodyWeight;
        }
      }
    }

    if (lumWeight === 0) return null;

    let bestBin = 0;
    let bestArcWeight = 0;
    for (let i = 0; i < BINS; i += 1) {
      const arcW =
        bins[(i + BINS - 1) % BINS].weight + bins[i].weight + bins[(i + 1) % BINS].weight;
      if (arcW > bestArcWeight) {
        bestArcWeight = arcW;
        bestBin = i;
      }
    }

    const totalBinWeighted = bins.reduce((acc, b) => acc + b.weight, 0);
    const coloredShare = totalBodyWeight > 0 ? totalColoredWeight / totalBodyWeight : 0;
    const dominance = totalBinWeighted > 0 ? bestArcWeight / totalBinWeighted : 0;

    if (coloredShare >= 0.04 && dominance >= 0.32 && bestArcWeight > 0) {
      const indices = [(bestBin + BINS - 1) % BINS, bestBin, (bestBin + 1) % BINS];
      let sinS = 0;
      let cosS = 0;
      let lS = 0;
      let wS = 0;
      for (const idx of indices) {
        sinS += bins[idx].sinSum;
        cosS += bins[idx].cosSum;
        lS += bins[idx].lSum;
        wS += bins[idx].weight;
      }
      let avgH = (Math.atan2(sinS, cosS) * 180) / Math.PI;
      if (avgH < 0) avgH += 360;
      const avgPaintL = wS > 0 ? lS / wS : 0.5;

      if (avgH < 20 || avgH >= 345) return avgPaintL < 0.40 ? "maroon" : "red";
      if (avgH < 44) return avgPaintL < 0.42 ? "brown" : "red";
      if (avgH < 70) return avgPaintL < 0.52 ? "brown" : "orange";
      if (avgH < 108) return "yellow";
      if (avgH < 178) return "green";
      if (avgH < 215) return "teal";
      if (avgH < 285) return "blue";
      return avgPaintL < 0.42 ? "maroon" : "purple";
    }

    const avgL = lumSum / lumWeight;
    if (avgL >= 0.76) return "white";
    if (avgL >= 0.52) return "silver";
    if (avgL >= 0.30) return "grey";
    return "black";
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
