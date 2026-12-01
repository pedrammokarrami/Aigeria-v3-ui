import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTypingEnergy,
  easeExpoOut,
  getDefaultBackdropLayer,
  selectProgressiveBackdropLayer,
  STUDIO_FALLBACK_BACKDROP_URL,
} from './backdropProgression';

test('backdropProgression computes typing energy and picks progressive environment layers', () => {
  assert.equal(computeTypingEnergy(''), 0);
  const singleWord = computeTypingEnergy('Valorant');
  const twoWords = computeTypingEnergy('Valorant Ascent');
  const fullPhrase = computeTypingEnergy('Valorant Ascent A site smoke');

  assert.ok(singleWord > 0 && singleWord < twoWords);
  assert.ok(twoWords < fullPhrase);
  assert.ok(fullPhrase <= 1 && fullPhrase >= 0.85);

  const defaultLayer = getDefaultBackdropLayer('');
  assert.equal(defaultLayer.imageUrl, STUDIO_FALLBACK_BACKDROP_URL);

  const nextLayer = selectProgressiveBackdropLayer(
    [
      {
        id: 'fps-general',
        imageUrl: '/assets/backdrops/fps-tactical-world.jpg',
        accentHex: '#38BDF8',
        relevanceScore: 0.58,
        environmentTag: 'TACTICAL FPS',
      },
      {
        id: 'fps-ascent-smoke',
        imageUrl: '/assets/backdrops/fps-site-smoke.jpg',
        accentHex: '#22D3EE',
        relevanceScore: 0.94,
        environmentTag: 'ASCENT • A SITE',
      },
    ],
    'fps-general',
  );

  assert.equal(nextLayer?.id, 'fps-ascent-smoke');
  assert.equal(
    selectProgressiveBackdropLayer(
      [
        {
          id: 'fps-ascent-smoke',
          imageUrl: '/assets/backdrops/fps-site-smoke.jpg',
          accentHex: '#22D3EE',
          relevanceScore: 0.94,
          environmentTag: 'ASCENT • A SITE',
        },
      ],
      'fps-ascent-smoke',
    ),
    null,
  );

  assert.equal(easeExpoOut(0), 0);
  assert.equal(easeExpoOut(1), 1);
  assert.ok(easeExpoOut(0.5) > 0.9);
});
