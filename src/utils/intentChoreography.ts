import type { ModuleType, SearchFlowPhase, SearchOptionCard } from '../types/aigameria';

const VIDEO_TERMS = /(video|clip|replay|projector|guide|tutorial|boss|lineup|walkthrough)/i;
const GAMEPAD_TERMS = /(gamepad|controller|joystick|combo|sensitivity|deadzone|ps5|xbox|dualsense|ipad|pc)/i;
const WEAPON_TERMS = /(weapon|gun|loadout|recoil|m4|rifle|aim|crosshair|fps|valorant|cs2|cod)/i;
const STRATEGY_TERMS = /(moba|dota|lol|lane|gank|draft|strategy|rts|macro|objective)/i;
const SPORTS_TERMS = /(football|soccer|fc|fifa|basketball|nba|formation|tactics|play)/i;

/**
 * Pure state-machine transition helper enforcing the strict 2-step search lock:
 * - IDLE: query is empty and no option selected
 * - OPTIONS: user typed a query, awaiting tap on a square suggestion card (modules strictly locked)
 * - EXECUTED: user explicitly tapped a square option card (required modules allowed to mount)
 */
export function deriveSearchFlowPhase(
  query: string,
  selectedOption: SearchOptionCard | null,
): SearchFlowPhase {
  if (selectedOption) return 'EXECUTED';
  if (query.trim().length > 0) return 'OPTIONS';
  return 'IDLE';
}

/**
 * Strict lock guard: modules (ANALYSIS, VIDEO_PROJECTOR, GAMEPAD) may ONLY render in EXECUTED phase.
 */
export function areModulesUnlocked(phase: SearchFlowPhase): boolean {
  return phase === 'EXECUTED';
}

/**
 * Categorizes an English gaming query to rank the most relevant disambiguation options first.
 */
export function inferPrimaryModuleHints(query: string): ModuleType[] {
  const normalized = query.trim();
  if (!normalized) return [];

  if (GAMEPAD_TERMS.test(normalized)) {
    return ['GAMEPAD', 'VIDEO_PROJECTOR', 'ANALYSIS'];
  }
  if (VIDEO_TERMS.test(normalized)) {
    return ['VIDEO_PROJECTOR', 'ANALYSIS', 'GAMEPAD'];
  }
  if (WEAPON_TERMS.test(normalized) || STRATEGY_TERMS.test(normalized) || SPORTS_TERMS.test(normalized)) {
    return ['ANALYSIS', 'VIDEO_PROJECTOR', 'GAMEPAD'];
  }
  return ['ANALYSIS', 'VIDEO_PROJECTOR', 'GAMEPAD'];
}

export function inferAnalysisSubmode(
  query: string,
): 'weapon' | 'strategy' | 'football' | 'basketball' | 'map' {
  const q = query.trim().toLowerCase();
  if (/(basketball|nba|hoops|pick and roll|court)/i.test(q)) return 'basketball';
  if (/(football|soccer|fc|fifa|formation|striker|pitch)/i.test(q)) return 'football';
  if (STRATEGY_TERMS.test(q)) return 'strategy';
  if (/(map|site|smoke|flank|rotate|ascent|mirage|bind|haven|split|sector|lineup)/i.test(q)) return 'map';
  if (WEAPON_TERMS.test(q)) return 'weapon';
  return 'map';
}
