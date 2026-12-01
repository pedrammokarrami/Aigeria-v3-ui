import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  areModulesUnlocked,
  deriveSearchFlowPhase,
  inferAnalysisSubmode,
  inferPrimaryModuleHints,
} from './intentChoreography.ts';
import type { SearchOptionCard } from '../types/aigameria.ts';

const SAMPLE_OPTION: SearchOptionCard = {
  id: 'opt-tactical-map',
  title: 'Tactical Map Breakdown',
  subtitle: 'Sector flanks, smoke lines, and rotation timings',
  gameBadge: 'FPS / TACTICAL',
  category: 'ANALYSIS',
  iconKey: 'map',
  accentColor: '#22D3EE',
  moduleTypes: ['ANALYSIS'],
};

describe('2-step search flow & module lock', () => {
  it('stays IDLE when query is empty and locks modules while typing in OPTIONS phase', () => {
    const idlePhase = deriveSearchFlowPhase('', null);
    assert.equal(idlePhase, 'IDLE');
    assert.equal(areModulesUnlocked(idlePhase), false);

    const typingPhase = deriveSearchFlowPhase('valorant recoil guide', null);
    assert.equal(typingPhase, 'OPTIONS');
    assert.equal(areModulesUnlocked(typingPhase), false);

    const executedPhase = deriveSearchFlowPhase('valorant recoil guide', SAMPLE_OPTION);
    assert.equal(executedPhase, 'EXECUTED');
    assert.equal(areModulesUnlocked(executedPhase), true);
  });

  it('infers ranked module hints and tactical submodes from English gaming queries', () => {
    assert.deepEqual(inferPrimaryModuleHints('PS5 DualSense combo trainer'), [
      'GAMEPAD',
      'VIDEO_PROJECTOR',
      'ANALYSIS',
    ]);
    assert.deepEqual(inferPrimaryModuleHints('Boss guide video replay'), [
      'VIDEO_PROJECTOR',
      'ANALYSIS',
      'GAMEPAD',
    ]);
    assert.equal(inferAnalysisSubmode('M4A1 weapon recoil loadout'), 'weapon');
    assert.equal(inferAnalysisSubmode('Dota 2 MOBA lane gank'), 'strategy');
    assert.equal(inferAnalysisSubmode('FC 25 football formation'), 'football');
    assert.equal(inferAnalysisSubmode('NBA basketball court play'), 'basketball');
    assert.equal(inferAnalysisSubmode('Mirage mid smoke execute'), 'map');
  });
});
