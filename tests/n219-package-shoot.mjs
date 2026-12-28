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
