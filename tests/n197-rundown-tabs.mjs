import assert from 'node:assert/strict';
import { RUNDOWN_TABS, normalizeTabKey, typeInTab, rowInTab, tabCounts, rundownHeadline } from '../lib/rundownTabs.js';
let passed = 0;
const test = (n, f) => { f(); passed += 1; };
const start = new Date('2026-12-23T00:00:00+06:00');
const endEx = new Date('2026-12-24T00:00:00+06:00');
const r = (type, o) => ({ id: type, content_type: type, slug_name: 'SLUG ' + type, scheduled_publish_time: '2026-12-23T10:00:00+06:00', shorts: [], ...o });
test('tab list', () => {
  assert.deepEqual(RUNDOWN_TABS.map((t) => t.key), ['all', 'explainer', 'live', 'package', 'short', 'show', 'card']);
});
test('normalize', () => {
  assert.equal(normalizeTabKey('short'), 'short');
  assert.equal(normalizeTabKey('videos'), 'all');
  assert.equal(normalizeTabKey('cards'), 'card');
  assert.equal(normalizeTabKey('zzz'), 'all');
  assert.equal(normalizeTabKey(null), 'all');
});
test('types', () => {
  assert.equal(typeInTab(r('RECORDED LIVE'), 'live'), true);
  assert.equal(typeInTab(r('LIVE'), 'live'), true);
  assert.equal(typeInTab(r('SOT'), 'short'), true);
  assert.equal(typeInTab(r('UNCUT'), 'short'), true);
  assert.equal(typeInTab(r('PODCAST'), 'show'), true);
  assert.equal(typeInTab(r('SHOW'), 'show'), true);
  assert.equal(typeInTab(r('SOT'), 'explainer'), false);
  assert.equal(typeInTab(r('PHOTO CARD'), 'card'), true);
  assert.equal(typeInTab(r('PHOTO CARD'), 'all'), true);
});
test('row in tab and clips', () => {
  const clip = { id: 'c1', publish_at: '2026-12-23T18:00:00+06:00', on_video_text: 'WOW' };
  const old = r('EXPLAINER', { scheduled_publish_time: '2026-12-01T10:00:00+06:00', shorts: [clip] });
  assert.equal(rowInTab(r('EXPLAINER'), 'explainer', start, endEx), true);
  assert.equal(rowInTab(r('EXPLAINER'), 'short', start, endEx), false);
  assert.equal(rowInTab(old, 'explainer', start, endEx), false);
  assert.equal(rowInTab(old, 'short', start, endEx), true);
  assert.equal(rowInTab(old, 'all', start, endEx), true);
  assert.equal(rowInTab(r('PHOTO CARD'), 'card', start, endEx), true);
  assert.equal(rowInTab(r('SOT'), 'short', start, endEx), true);
});
test('counts', () => {
  const clip = { id: 'c1', publish_at: '2026-12-23T18:00:00+06:00', on_video_text: 'WOW' };
  const rows = [r('EXPLAINER'), r('SOT'), r('PHOTO CARD'), r('EXPLAINER', { id: 'x', scheduled_publish_time: '2026-12-01T10:00:00+06:00', shorts: [clip] })];
  assert.deepEqual(tabCounts(rows, start, endEx), { all: 4, explainer: 1, live: 0, package: 0, short: 2, show: 0, card: 1 });
});
test('headline', () => {
  const clip = { id: 'c1', publish_at: '2026-12-23T18:00:00+06:00', on_video_text: 'WOW' };
  const old = r('EXPLAINER', { scheduled_publish_time: '2026-12-01T10:00:00+06:00', shorts: [clip, { ...clip, id: 'c2', on_video_text: 'NEXT' }] });
  assert.deepEqual(rundownHeadline(old, start, endEx), { text: 'WOW / NEXT', fromClip: true });
  assert.deepEqual(rundownHeadline(r('EXPLAINER', { shorts: [clip] }), start, endEx), { text: 'SLUG EXPLAINER', fromClip: false });
  assert.deepEqual(rundownHeadline({ ...old, shorts: [{ ...clip, on_video_text: '' }] }, start, endEx), { text: 'SLUG EXPLAINER', fromClip: false });
  assert.deepEqual(rundownHeadline(r('SOT'), start, endEx), { text: 'SLUG SOT', fromClip: false });
});
console.log(`n197 rundown tabs: ${passed} passed`);
