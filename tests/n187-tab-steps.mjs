import assert from 'node:assert/strict';
import { stepsFor, stepCounts } from '../lib/tabSteps.js';
let passed = 0;
const test = (n, f) => { f(); passed += 1; };
const done = (steps) => steps.filter((s) => s.done).map((s) => s.key);
test('production: shooting started', () => {
  const s = stepsFor('production', { content_type: 'EXPLAINER', status: 'Shooting', shoot_started_at: '2026-12-22T05:00:00Z' });
  assert.deepEqual(s.map((x) => x.key), ['ready', 'start', 'play', 'finish', 'files']);
  assert.deepEqual(done(s), ['ready', 'start']);
  assert.deepEqual(stepCounts(s), { done: 2, total: 4 });
});
test('production: all done', () => {
  const s = stepsFor('production', { content_type: 'EXPLAINER', status: 'Editing', shoot_finished_at: 'x', files_delivered_at: 'y' });
  assert.deepEqual(stepCounts(s), { done: 4, total: 4 });
});
test('production: draft', () => {
  const s = stepsFor('production', { content_type: 'EXPLAINER', status: 'Draft' });
  assert.deepEqual(done(s), []);
});
test('editorial: podcast has one step', () => {
  const s = stepsFor('editorial', { content_type: 'PODCAST', status: 'Draft' });
  assert.equal(s.length, 1);
  assert.equal(s[0].actionId, 'ready_for_shoot');
});
test('editorial: explainer two steps', () => {
  const s = stepsFor('editorial', { content_type: 'EXPLAINER', status: 'Script Submitted' });
  assert.deepEqual(done(s), ['submitted']);
});
test('publish steps and photo cards', () => {
  assert.deepEqual(done(stepsFor('packaging', { content_type: 'EXPLAINER', status: 'Scheduled' })), ['ready', 'scheduled']);
  assert.deepEqual(stepsFor('production', { content_type: 'PHOTO CARD', status: 'Draft' }), []);
});
console.log(`n187-tab-steps: ${passed} tests passed`);
