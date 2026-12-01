import type {
  LocalVisionPayload,
  VisionDetectionBox,
  VisionTimelineEvent,
} from '../types/aigameria';
import {
  analyzeFrameMetrics,
  computeHistogramDelta,
  shouldUseLightweightVisionMode,
} from '../utils/visionMetrics';

export interface VisionAnalysisProgress {
  stage: 'decoding' | 'keyframes' | 'ocr' | 'florence2' | 'resolving';
  message: string;
}

export interface LocalVisionResult {
  payload: LocalVisionPayload;
  previewDataUrl: string;
}

interface SampledFrame {
  frameIndex: number;
  timestampSec: number;
  dataUrl: string;
  sharpnessScore: number;
  hudSignals: string[];
  dominantZones: string[];
}

interface OcrInstanceLike {
  detect: (
    image: string | { data: Uint8Array | Uint8ClampedArray; width: number; height: number },
  ) => Promise<{ texts: Array<{ text: string; mean: number }> }>;
}

let ocrInstancePromise: Promise<OcrInstanceLike | null> | null = null;
let sharedVisionWorker: Worker | null = null;

async function getOcrInstance(): Promise<OcrInstanceLike | null> {
  if (ocrInstancePromise) return ocrInstancePromise;

  ocrInstancePromise = (async () => {
    try {
      const ort = await import('onnxruntime-web');
      ort.env.wasm.wasmPaths = '/assets/ort/';
      ort.env.wasm.numThreads = 1;

      const { default: Ocr } = await import('@gutenye/ocr-browser');
      const instance = await Ocr.create({
        models: {
          detectionPath:
            import.meta.env.VITE_OCR_DET_MODEL_URL || '/assets/ocr/ch_PP-OCRv4_det_infer.onnx',
          recognitionPath:
            import.meta.env.VITE_OCR_REC_MODEL_URL || '/assets/ocr/ch_PP-OCRv4_rec_infer.onnx',
          dictionaryPath:
            import.meta.env.VITE_OCR_DICT_URL || '/assets/ocr/ppocr_keys_v1.txt',
        },
        onnxOptions: {
          executionProviders: ['wasm'],
        },
      });
      return instance as unknown as OcrInstanceLike;
    } catch {
      return null;
    }
  })();

  return ocrInstancePromise;
}

async function runOcrOnDataUrl(dataUrl: string): Promise<string[]> {
  const ocr = await getOcrInstance();
  if (!ocr) return [];

  try {
    const res = await ocr.detect(dataUrl);
    const cleaned = (res?.texts ?? [])
      .filter((line) => line && typeof line.text === 'string' && line.text.trim().length > 1)
      .filter((line) => typeof line.mean !== 'number' || line.mean >= 0.45)
      .map((line) => line.text.trim())
      .slice(0, 12);
    return Array.from(new Set(cleaned));
  } catch {
    return [];
  }
}

function getOrCreateVisionWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (!sharedVisionWorker) {
    sharedVisionWorker = new Worker(new URL('../workers/visionWorker.ts', import.meta.url), {
      type: 'module',
    });
  }
  return sharedVisionWorker;
}

async function runFlorence2OnFrame(
  dataUrl: string,
  timeoutMs = 12000,
): Promise<{ caption: string; objects: VisionDetectionBox[] } | null> {
  const worker = getOrCreateVisionWorker();
  if (!worker) return null;

  return new Promise((resolve) => {
    const id = `vf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let settled = false;

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.removeEventListener('message', onMessage);
      resolve(null);
    }, timeoutMs);

    const onMessage = (event: MessageEvent) => {
      const msg = event.data as {
        id?: string;
        ok?: boolean;
        caption?: string;
        objects?: VisionDetectionBox[];
      };
      if (!msg || msg.id !== id) return;
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.removeEventListener('message', onMessage);

      if (msg.ok) {
        resolve({
          caption: msg.caption ?? '',
          objects: Array.isArray(msg.objects) ? msg.objects : [],
        });
      } else {
        resolve(null);
      }
    };

    worker.addEventListener('message', onMessage);
    worker.postMessage({ id, type: 'analyze-frame', imageDataUrl: dataUrl });
  });
}

function drawScaledFrameToCanvas(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxEdge = 640,
): { dataUrl: string; rgba: Uint8ClampedArray; width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(srcWidth, srcHeight, 1));
  const width = Math.max(32, Math.round(srcWidth * scale));
  const height = Math.max(32, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('2D Canvas context unavailable for vision scan');
  }

  ctx.drawImage(source, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
  return { dataUrl, rgba: imageData.data, width, height };
}

async function sampleImageFile(file: File): Promise<SampledFrame[]> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode selected image'));
      el.src = objectUrl;
    });

    const drawn = drawScaledFrameToCanvas(img, img.naturalWidth || 640, img.naturalHeight || 360);
    const metrics = analyzeFrameMetrics(drawn.rgba, drawn.width, drawn.height);

    return [
      {
        frameIndex: 0,
        timestampSec: 0,
        dataUrl: drawn.dataUrl,
        sharpnessScore: Math.round(metrics.sharpnessScore),
        hudSignals: metrics.hudSignals,
        dominantZones: metrics.dominantZones,
      },
    ];
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function extractSmartVideoKeyframes(file: File): Promise<SampledFrame[]> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Unable to decode selected video'));
      video.src = objectUrl;
    });

    const duration = Number.isFinite(video.duration) && video.duration > 0.2 ? video.duration : 2.5;
    const candidateCount = 10;
    const targetMaxFrames = 5;
    const kept: SampledFrame[] = [];
    const keptHistograms: number[][] = [];
    const fallbackCandidates: { frame: SampledFrame; hist: number[] }[] = [];

    for (let i = 0; i < candidateCount; i++) {
      const seekSec = Math.min(duration - 0.05, Math.max(0.05, (duration * (i + 0.5)) / candidateCount));
      await new Promise<void>((resolve) => {
        const onSeeked = () => {
          video.removeEventListener('seeked', onSeeked);
          resolve();
        };
        video.addEventListener('seeked', onSeeked);
        video.currentTime = seekSec;
      });

      const drawn = drawScaledFrameToCanvas(
        video,
        video.videoWidth || 640,
        video.videoHeight || 360,
      );
      const metrics = analyzeFrameMetrics(drawn.rgba, drawn.width, drawn.height);

      const frame: SampledFrame = {
        frameIndex: kept.length,
        timestampSec: Number(seekSec.toFixed(2)),
        dataUrl: drawn.dataUrl,
        sharpnessScore: Math.round(metrics.sharpnessScore),
        hudSignals: metrics.hudSignals,
        dominantZones: metrics.dominantZones,
      };
      fallbackCandidates.push({ frame, hist: metrics.histogram });

      // Skip blurry frames (very low Laplacian variance)
      if (metrics.sharpnessScore < 18) continue;

      // Skip near-duplicate frames (histogram delta < 0.08)
      const isDuplicate = keptHistograms.some(
        (prev) => computeHistogramDelta(prev, metrics.histogram) < 0.08,
      );
      if (isDuplicate) continue;

      kept.push(frame);
      keptHistograms.push(metrics.histogram);
      if (kept.length >= targetMaxFrames) break;
    }

    if (kept.length === 0 && fallbackCandidates.length > 0) {
      const sharpest = [...fallbackCandidates].sort(
        (a, b) => b.frame.sharpnessScore - a.frame.sharpnessScore,
      );
      return sharpest.slice(0, Math.min(3, sharpest.length)).map((c, idx) => ({
        ...c.frame,
        frameIndex: idx,
      }));
    }

    return kept;
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

async function detectLightweightMode(): Promise<boolean> {
  const nav = navigator as unknown as {
    deviceMemory?: number;
    userAgent: string;
    gpu?: { requestAdapter?: () => Promise<unknown | null> };
  };
  let hasWebGpu = false;
  try {
    if (nav.gpu?.requestAdapter) {
      hasWebGpu = Boolean(await nav.gpu.requestAdapter());
    }
  } catch {
    hasWebGpu = false;
  }
  return shouldUseLightweightVisionMode({
    deviceMemory: nav.deviceMemory,
    userAgent: nav.userAgent || '',
    hasWebGpu,
  });
}

export async function analyzeGameMediaLocally(
  file: File,
  onProgress?: (progress: VisionAnalysisProgress) => void,
  signal?: AbortSignal,
): Promise<LocalVisionResult> {
  const isVideo = file.type.startsWith('video/');
  const mediaType: 'image' | 'video' = isVideo ? 'video' : 'image';

  onProgress?.({
    stage: isVideo ? 'keyframes' : 'decoding',
    message: isVideo ? 'Extracting sharp gameplay keyframes...' : 'Scanning HUD frame...',
  });

  const frames = isVideo ? await extractSmartVideoKeyframes(file) : await sampleImageFile(file);
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const useLightweight = await detectLightweightMode();
  let florenceUsed = false;

  const timelineEvents: VisionTimelineEvent[] = [];
  const allHudTexts = new Set<string>();
  const allObjects: VisionDetectionBox[] = [];

  for (let i = 0; i < frames.length; i++) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const frame = frames[i];

    onProgress?.({
      stage: 'ocr',
      message: isVideo
        ? `Reading HUD frame ${i + 1}/${frames.length}...`
        : 'Running local HUD OCR...',
    });

    const ocrTexts = await runOcrOnDataUrl(frame.dataUrl);
    ocrTexts.forEach((t) => allHudTexts.add(t));

    let caption = frame.hudSignals.join(', ');
    let objects: VisionDetectionBox[] = [];

    if (!useLightweight) {
      onProgress?.({
        stage: 'florence2',
        message: 'Analyzing tactical scene...',
      });
      const florenceOut = await runFlorence2OnFrame(frame.dataUrl);
      if (florenceOut && (florenceOut.caption || florenceOut.objects.length > 0)) {
        florenceUsed = true;
        if (florenceOut.caption) caption = florenceOut.caption;
        objects = florenceOut.objects;
        objects.forEach((obj) => allObjects.push(obj));
      }
    }

    if (frame.dominantZones.length > 0 && !caption.includes('Zone')) {
      caption = `${caption}${caption ? ' • ' : ''}${frame.dominantZones.join(', ')}`;
    }

    timelineEvents.push({
      frameIndex: i,
      timestampSec: frame.timestampSec,
      sharpnessScore: frame.sharpnessScore,
      caption: caption || 'Gameplay HUD frame analyzed',
      ocrTexts,
      detectedObjects: objects,
    });
  }

  const modeUsed: LocalVisionPayload['modeUsed'] = florenceUsed
    ? 'florence2+ocr'
    : 'lightweight-mobile-ocr';

  const extractedHudText = Array.from(allHudTexts);
  const topCaption = timelineEvents[0]?.caption || 'Gameplay screen analyzed';
  const summaryParts = [topCaption];
  if (extractedHudText.length > 0) {
    summaryParts.push(`HUD: ${extractedHudText.slice(0, 4).join(' · ')}`);
  }
  if (isVideo && timelineEvents.length > 1) {
    summaryParts.push(`${timelineEvents.length} keyframes`);
  }

  const payload: LocalVisionPayload = {
    mediaType,
    modeUsed,
    summary: summaryParts.join(' — '),
    timelineEvents,
    detectedObjects: allObjects.slice(0, 20),
    extractedHudText,
    capturedAt: new Date().toISOString(),
  };

  return {
    payload,
    previewDataUrl: frames[0]?.dataUrl ?? '',
  };
}
