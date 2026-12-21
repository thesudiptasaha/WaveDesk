import assert from 'node:assert/strict';
import { typeConfig, typeHasScript, typeIsCard, getActions, stepProgress, CONTENT_TYPES } from '../lib/core.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
}
const writer = { id: 1, full_name: 'W', role: 'general', active: true, can_write_edit_scripts: true };
const plain = { id: 2, full_name: 'P', role: 'general', active: true };
const mgr = { id: 3, full_name: 'M', role: 'manager', active: true };

test('PODCAST is a known type, has the topics box and a shoot', () => {
  assert.ok(CONTENT_TYPES.includes('PODCAST'));
  assert.equal(typeHasScript('PODCAST'), true);
  assert.equal(typeIsCard('PODCAST'), false);
  assert.equal(typeConfig('PODCAST').skipsShoot, false);
  assert.equal(typeConfig('PODCAST').scriptLabel, 'Discussion topics');
});

test('Draft podcast: one button, Ready for Shoot, no script submit', () => {
  const row = { id: 1, content_type: 'PODCAST', status: 'Draft', script: '' };
  const acts = getActions(row, writer, {});
  const ids = acts.map((a) => a.id);
  assert.ok(ids.includes('ready_for_shoot'));
  assert.ok(!ids.includes('submit'));
  const a = acts.find((x) => x.id === 'ready_for_shoot');
  assert.equal(a.to, 'Ready for Shoot');
  assert.equal(a.allowed, true);
});

test('only writers and managers may press it', () => {
  const row = { id: 1, content_type: 'PODCAST', status: 'Draft' };
  const byPlain = getActions(row, plain, {}).find((x) => x.id === 'ready_for_shoot');
  assert.equal(byPlain.allowed, false);
  const byMgr = getActions(row, mgr, {}).find((x) => x.id === 'ready_for_shoot');
  assert.equal(byMgr.allowed, true);
});

test('Explainer still has Submit Script, Uncut still has Footage Ready', () => {
  const ex = getActions({ id: 2, content_type: 'EXPLAINER', status: 'Draft', script: 'x' }, writer, {}).map((a) => a.id);
  assert.ok(ex.includes('submit'));
  const un = getActions({ id: 3, content_type: 'UNCUT', status: 'Draft' }, mgr, {}).map((a) => a.id);
  assert.ok(un.includes('footage_ready'));
});

test('editorial step is done once the podcast is Ready for Shoot', () => {
  assert.equal(stepProgress({ content_type: 'PODCAST', status: 'Ready for Shoot' }).editorial, true);
  assert.equal(stepProgress({ content_type: 'PODCAST', status: 'Draft' }).editorial, false);
});

console.log(`All ${passed} tests passed.`);
