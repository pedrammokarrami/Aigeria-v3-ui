import type { BackdropLayer } from '../types/aigameria';

export const STUDIO_FALLBACK_BACKDROP_URL = '/assets/backdrops/nexus-studio-keyart.jpg';

export function getDefaultBackdropLayer(customUrl?: string | null): BackdropLayer {
  const candidate =
    (typeof customUrl === 'string' && customUrl.trim()) ||
    STUDIO_FALLBACK_BACKDROP_URL;

  return {
    id: 'backdrop-nexus-studio-idle',
    imageUrl: candidate,
    accentHex: '#22D3EE',
    relevanceScore: 0.25,
    environmentTag: 'NEXUS STUDIO',
  };
}

/**
 * Pure keystroke energy curve (0.0 -> 1.0) with 0ms latency feedback:
 * every character and specificity token smoothly raises holographic energy.
 */
export function computeTypingEnergy(query: string): number {
  const trimmed = query.trim();
  if (!trimmed) return 0;

  const charFactor = Math.min(trimmed.length / 28, 1) * 0.65;
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const wordFactor = Math.min(wordCount / 5, 1) * 0.35;

  return Number(Math.min(1, Math.max(0.06, charFactor + wordFactor)).toFixed(3));
}

/**
 * Selects the highest-relevance progressive environment layer from a backend response
 * that differs from the currently displayed layer, or upgrades when relevance climbs.
 */
export function selectProgressiveBackdropLayer(
  layers: BackdropLayer[],
  currentLayerId: string,
): BackdropLayer | null {
  if (!Array.isArray(layers) || layers.length === 0) return null;

  const sorted = [...layers].sort((a, b) => b.relevanceScore - a.relevanceScore);
  const best = sorted[0];
  if (!best) return null;
  if (best.id !== currentLayerId) {
    return best;
  }
  return null;
}

/**
 * Cubic-bezier(0.16, 1, 0.3, 1) easing approximation for deterministic 1100ms GLSL dissolve.
 */
export function easeExpoOut(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped === 1) return 1;
  return 1 - Math.pow(2, -10 * clamped);
}
