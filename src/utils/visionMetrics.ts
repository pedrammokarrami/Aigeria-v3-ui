export interface VisionCanvasMetrics {
  sharpnessScore: number;
  histogram: number[];
  hudSignals: string[];
  dominantZones: string[];
}

export interface MemoryGuardInput {
  deviceMemory?: number;
  userAgent: string;
  hasWebGpu: boolean;
}

/**
 * Automatic Mobile Low-Memory Guard (Zero iOS Tab Crashes):
 * Engages lightweight Canvas + OCR-only mode when deviceMemory < 4GB,
 * or on iOS/iPadOS WebKit without WebGPU support.
 */
export function shouldUseLightweightVisionMode(input: MemoryGuardInput): boolean {
  if (typeof input.deviceMemory === 'number' && input.deviceMemory > 0 && input.deviceMemory < 4) {
    return true;
  }
  const isIosWebKit =
    /iPad|iPhone|iPod/i.test(input.userAgent) ||
    (/Macintosh/i.test(input.userAgent) && /Mobile/i.test(input.userAgent));
  if (isIosWebKit && !input.hasWebGpu) {
    return true;
  }
  return false;
}

/**
 * Computes discrete 4-neighbor Laplacian variance over luma values.
 * Higher variance indicates sharper edges; very low scores flag motion/out-of-focus blur.
 */
export function computeLaplacianVariance(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): number {
  if (width < 3 || height < 3 || rgba.length < width * height * 4) {
    return 0;
  }

  const luma = new Float32Array(width * height);
  for (let i = 0, p = 0; p < width * height; p++, i += 4) {
    luma[p] = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
  }

  let sum = 0;
  let sumSq = 0;
  let count = 0;

  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = row + x;
      const lap =
        luma[idx - 1] +
        luma[idx + 1] +
        luma[idx - width] +
        luma[idx + width] -
        4 * luma[idx];
      sum += lap;
      sumSq += lap * lap;
      count++;
    }
  }

  if (count === 0) return 0;
  const mean = sum / count;
  return Math.max(0, sumSq / count - mean * mean);
}

/**
 * Computes a compact 24-bin normalized color histogram (8 R + 8 G + 8 B)
 * for fast near-duplicate frame filtering during smart video keyframe sampling.
 */
export function computeNormalizedRgbHistogram(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): number[] {
  const bins = new Array<number>(24).fill(0);
  const totalPixels = Math.min(width * height, Math.floor(rgba.length / 4));
  if (totalPixels <= 0) return bins;

  for (let p = 0; p < totalPixels; p++) {
    const i = p * 4;
    const rBin = Math.min(7, rgba[i] >> 5);
    const gBin = Math.min(7, rgba[i + 1] >> 5);
    const bBin = Math.min(7, rgba[i + 2] >> 5);
    bins[rBin] += 1;
    bins[8 + gBin] += 1;
    bins[16 + bBin] += 1;
  }

  const denom = totalPixels * 3;
  return bins.map((v) => v / denom);
}

/**
 * L1 distance between two normalized histograms in [0, 2].
 * Near-duplicate frames produce delta < 0.08.
 */
export function computeHistogramDelta(histA: number[], histB: number[]): number {
  const len = Math.min(histA.length, histB.length);
  if (len === 0) return 1;
  let diff = 0;
  for (let i = 0; i < len; i++) {
    diff += Math.abs(histA[i] - histB[i]);
  }
  return diff;
}

/**
 * Lightweight Canvas HUD Scanner:
 * Inspects edge bands (top boss/compass strip, bottom-left health/radar, bottom-right ammo/abilities)
 * to infer tactical HUD signals (health bars, ability cooldowns, minimap presence) cleanly on low-memory devices.
 */
export function scanCanvasHudSignals(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): { hudSignals: string[]; dominantZones: string[] } {
  if (width < 16 || height < 16 || rgba.length < width * height * 4) {
    return { hudSignals: [], dominantZones: [] };
  }

  let redCount = 0;
  let greenCount = 0;
  let cyanCount = 0;
  let amberCount = 0;
  let topBandActive = 0;
  let bottomLeftActive = 0;
  let bottomRightActive = 0;

  const stride = Math.max(1, Math.floor(Math.min(width, height) / 64));
  let sampled = 0;

  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      sampled++;

      const isEdgeBand = y < height * 0.16 || y > height * 0.78;
      if (r > 180 && g < 85 && b < 85) {
        redCount++;
        if (y < height * 0.18) topBandActive++;
      } else if (g > 175 && r < 100 && b < 140) {
        greenCount++;
        if (y > height * 0.72 && x < width * 0.4) bottomLeftActive++;
      } else if (b > 175 && g > 155 && r < 110) {
        cyanCount++;
        if (y > height * 0.72 && x > width * 0.6) bottomRightActive++;
      } else if (r > 185 && g > 135 && b < 85 && isEdgeBand) {
        amberCount++;
      }
    }
  }

  if (sampled === 0) return { hudSignals: [], dominantZones: [] };

  const hudSignals: string[] = [];
  const dominantZones: string[] = [];

  if (redCount / sampled > 0.015) {
    hudSignals.push('Hostile / Health Bar Telemetry');
  }
  if (greenCount / sampled > 0.012) {
    hudSignals.push('Squad / Vitality Status');
  }
  if (cyanCount / sampled > 0.018) {
    hudSignals.push('Tactical Ability / Shield Gauge');
  }
  if (amberCount / sampled > 0.01) {
    hudSignals.push('Objective / Golden Pickup Marker');
  }

  if (topBandActive > 2) dominantZones.push('Top Compass / Boss Bar');
  if (bottomLeftActive > 2) dominantZones.push('Bottom-Left Minimap / HP');
  if (bottomRightActive > 2) dominantZones.push('Bottom-Right Weapon / Abilities');

  if (hudSignals.length === 0) {
    hudSignals.push('Live Gameplay Viewport');
  }

  return { hudSignals, dominantZones };
}

export function analyzeFrameMetrics(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): VisionCanvasMetrics {
  const sharpnessScore = computeLaplacianVariance(rgba, width, height);
  const histogram = computeNormalizedRgbHistogram(rgba, width, height);
  const { hudSignals, dominantZones } = scanCanvasHudSignals(rgba, width, height);
  return {
    sharpnessScore,
    histogram,
    hudSignals,
    dominantZones,
  };
}
