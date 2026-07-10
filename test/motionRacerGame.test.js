import test from 'node:test';
import assert from 'node:assert/strict';
import { MOTION_RACER_THEMES, normalizeMotionRacerTheme } from '../src/motionRacerGame.js';

test('motion racer themes are kid-friendly and normalize by id', () => {
  assert.ok(MOTION_RACER_THEMES.length >= 4);
  assert.equal(normalizeMotionRacerTheme('moon-cookie-run').name, 'Moon Cookie Run');
  assert.equal(normalizeMotionRacerTheme('not-real').id, MOTION_RACER_THEMES[0].id);
});
