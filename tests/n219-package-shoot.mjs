import test from 'node:test';
import assert from 'node:assert/strict';
import { typeConfig } from '../lib/core.js';
import { isProductionEligibleType } from '../lib/production.js';
import { PRODUCTION_CONTENT_TYPES } from '../utils/constants.js';

test('Package now goes through the shoot like the other video types', () => {
  const c = typeConfig('PACKAGE');
  assert.equal(c.skipsShoot, false);
  assert.equal(c.afterScript, 'Ready for Shoot');
  assert.equal(isProductionEligibleType('PACKAGE'), true);
  assert.ok(PRODUCTION_CONTENT_TYPES.includes('PACKAGE'));
});
test('Package keeps the crew columns needed to shoot, hides the rest', () => {
  const h = typeConfig('PACKAGE').hiddenCredits;
  for (const k of ['camera_operator', 'production_manager', 'sound_recordist', 'data_wrangler']) assert.ok(!h.includes(k), k);
  assert.ok(h.includes('teleprompter_operator'));
});
test('Package still goes to the editor after the shoot (post stage)', () => {
  const c = typeConfig('PACKAGE');
  assert.equal(c.hasPostStage, true);
  assert.equal(c.usesVideoEditor, true);
});

import { getActions, statusLabel, canRunShoot } from '../lib/core.js';
test('N220: Package shoot step is a voice recording step', () => {
  assert.equal(statusLabel('Shooting', 'PACKAGE'), 'Recording');
  assert.equal(statusLabel('Ready for Shoot', 'PACKAGE'), 'Ready for Recording');
  assert.equal(statusLabel('Shooting', 'SOT'), 'Shooting');
  assert.equal(statusLabel('Editing', 'PACKAGE'), 'Editing');
  const voice = { active: true, full_name: 'Rina', role: 'general', role_voice_over_artist: true };
  const row = { content_type: 'PACKAGE', status: 'Ready for Shoot', voice_over_artist: 'Rina' };
  assert.equal(canRunShoot(voice, row), true);
  assert.equal(canRunShoot(voice, { ...row, content_type: 'SOT' }), false);
});
