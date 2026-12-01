import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHistogramDelta,
  computeLaplacianVariance,
  computeNormalizedRgbHistogram,
  scanCanvasHudSignals,
  shouldUseLightweightVisionMode,
} from './visionMetrics';

function makeSolidRgba(width: number, height: number, r: number, g: number, b: number): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = r;
    buf[i + 1] = g;
    buf[i + 2] = b;
    buf[i + 3] = 255;
  }
  return buf;
}

test('shouldUseLightweightVisionMode engages on low-memory devices and iOS WebKit without WebGPU', () => {
  assert.equal(
    shouldUseLightweightVisionMode({
      deviceMemory: 2,
      userAgent: 'Mozilla/5.0 (Linux; Android 14)',
      hasWebGpu: false,
    }),
    true,
  );
  assert.equal(
    shouldUseLightweightVisionMode({
      deviceMemory: undefined,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15',
      hasWebGpu: false,
    }),
    true,
  );
  assert.equal(
    shouldUseLightweightVisionMode({
      deviceMemory: 8,
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0.0.0',
      hasWebGpu: true,
    }),
    false,
  );
});

test('computeLaplacianVariance scores crisp edges significantly higher than flat blurry frames', () => {
  const width = 24;
  const height = 24;
  const flat = makeSolidRgba(width, height, 100, 100, 100);
  const crisp = makeSolidRgba(width, height, 20, 20, 20);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((x + y) % 2 === 0) {
        const idx = (y * width + x) * 4;
        crisp[idx] = 235;
        crisp[idx + 1] = 235;
        crisp[idx + 2] = 235;
      }
    }
  }

  assert.equal(computeLaplacianVariance(flat, width, height), 0);
  assert.ok(computeLaplacianVariance(crisp, width, height) > 10000);
});

test('computeHistogramDelta distinguishes identical frames from visually distinct frames', () => {
  const redA = computeNormalizedRgbHistogram(makeSolidRgba(16, 16, 220, 20, 20), 16, 16);
  const redB = computeNormalizedRgbHistogram(makeSolidRgba(16, 16, 220, 20, 20), 16, 16);
  const cyan = computeNormalizedRgbHistogram(makeSolidRgba(16, 16, 10, 210, 240), 16, 16);

  assert.equal(computeHistogramDelta(redA, redB), 0);
  assert.ok(computeHistogramDelta(redA, cyan) > 0.9);
});

test('scanCanvasHudSignals detects top red health bars and bottom-right cyan abilities', () => {
  const width = 64;
  const height = 64;
  const buf = makeSolidRgba(width, height, 18, 22, 32);

  // Paint top boss bar in red
  for (let y = 2; y < 8; y++) {
    for (let x = 16; x < 48; x++) {
      const idx = (y * width + x) * 4;
      buf[idx] = 230;
      buf[idx + 1] = 30;
      buf[idx + 2] = 30;
    }
  }
  // Paint bottom-right ability icon in cyan
  for (let y = 50; y < 60; y++) {
    for (let x = 44; x < 60; x++) {
      const idx = (y * width + x) * 4;
      buf[idx] = 20;
      buf[idx + 1] = 210;
      buf[idx + 2] = 240;
    }
  }

  const result = scanCanvasHudSignals(buf, width, height);
  assert.ok(result.hudSignals.includes('Hostile / Health Bar Telemetry'));
  assert.ok(result.hudSignals.includes('Tactical Ability / Shield Gauge'));
  assert.ok(result.dominantZones.includes('Top Compass / Boss Bar'));
  assert.ok(result.dominantZones.includes('Bottom-Right Weapon / Abilities'));
});
