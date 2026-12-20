import assert from 'node:assert/strict';
import { isPublishRowIncluded, upsertPublishRow, isMyPublishContent, publishSectionOf, groupPublishRows, formatRelativePublishTime } from '../lib/publish.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
}

const NOW = new Date('2026-12-20T10:00:00Z'); // 16:00 in Dhaka
const nowMs = NOW.getTime();
const min = (m) => new Date(nowMs + m * 60000).toISOString();
const mk = (o) => ({ id: o.id || 1, content_type: 'EXPLAINER', channel: 'The Wave', ...o });

test('inclusion: open statuses and published today only', () => {
  assert.equal(isPublishRowIncluded(mk({ status: 'Scheduled' }), NOW), true);
  assert.equal(isPublishRowIncluded(mk({ status: 'Ready to Publish' }), NOW), true);
  assert.equal(isPublishRowIncluded(mk({ status: 'Editing' }), NOW), false);
  assert.equal(isPublishRowIncluded(mk({ status: 'Published', went_live_at: '2026-12-20T05:00:00Z' }), NOW), true);
  assert.equal(isPublishRowIncluded(mk({ status: 'Published', went_live_at: '2026-12-19T05:00:00Z' }), NOW), false);
  assert.equal(isPublishRowIncluded(mk({ status: 'Published', published_at: '2026-12-20T05:00:00Z' }), NOW), true);
});

test('upsert adds, replaces and removes', () => {
  const a = mk({ id: 1, status: 'Scheduled' });
  let list = upsertPublishRow([], a, NOW);
  assert.equal(list.length, 1);
  list = upsertPublishRow(list, { ...a, slug_name: 'X' }, NOW);
  assert.equal(list[0].slug_name, 'X');
  list = upsertPublishRow(list, { ...a, status: 'Editing' }, NOW);
  assert.equal(list.length, 0);
});

test('only mine: assigned to me, or unassigned and I am a Publisher', () => {
  const asha = { full_name: 'Asha', role_publisher: true };
  assert.equal(isMyPublishContent(mk({ publisher: 'Asha' }), asha), true);
  assert.equal(isMyPublishContent(mk({ publisher: 'Ravi' }), asha), false);
  assert.equal(isMyPublishContent(mk({ publisher: '' }), asha), true);
  assert.equal(isMyPublishContent(mk({ publisher: '' }), { full_name: 'Asha' }), false);
});

test('sections', () => {
  assert.equal(publishSectionOf(mk({ status: 'Scheduled', scheduled_publish_time: min(40) }), nowMs), 'next');
  assert.equal(publishSectionOf(mk({ status: 'Ready to Publish', scheduled_publish_time: min(300) }), nowMs), 'attention');
  assert.equal(publishSectionOf(mk({ status: 'Scheduled', scheduled_publish_time: min(300) }), nowMs), 'scheduled');
  assert.equal(publishSectionOf(mk({ status: 'Scheduled', scheduled_publish_time: min(-30) }), nowMs), 'check');
  assert.equal(publishSectionOf(mk({ status: 'Scheduled', scheduled_publish_time: min(-5) }), nowMs), 'next');
  assert.equal(publishSectionOf(mk({ status: 'Ready to Publish', content_type: 'PHOTO CARD', scheduled_publish_time: min(300) }), nowMs), 'cards');
  assert.equal(publishSectionOf(mk({ status: 'Published', went_live_at: min(-20) }), nowMs), 'today');
});

test('grouping: counts, channel filter, only mine', () => {
  const rows = [
    mk({ id: 1, status: 'Scheduled', scheduled_publish_time: min(30), publisher: 'Asha' }),
    mk({ id: 2, status: 'Scheduled', scheduled_publish_time: min(10), publisher: 'Ravi', channel: 'Sports' }),
    mk({ id: 3, status: 'Ready to Publish', scheduled_publish_time: min(400), publisher: '' }),
    mk({ id: 4, status: 'Published', went_live_at: min(-60), publisher: 'Asha' }),
  ];
  const asha = { full_name: 'Asha', role_publisher: true };
  const all = groupPublishRows(rows, { actor: asha, now: NOW });
  assert.deepEqual(all.sections.next.map((r) => r.id), [2, 1]);
  assert.equal(all.counts.attention, 1);
  assert.equal(all.counts.today, 1);
  assert.equal(all.totalBeforeChannel, 4);
  const mine = groupPublishRows(rows, { actor: asha, onlyMine: true, now: NOW });
  assert.equal(mine.totalBeforeChannel, 3);
  const sports = groupPublishRows(rows, { actor: asha, channel: 'Sports', now: NOW });
  assert.deepEqual(sports.sections.next.map((r) => r.id), [2]);
});

test('relative time', () => {
  assert.equal(formatRelativePublishTime(min(35), nowMs), 'in 35 min');
  assert.equal(formatRelativePublishTime(min(-12), nowMs), '12 min late');
  assert.equal(formatRelativePublishTime(min(180), nowMs), 'in 3 h');
  assert.equal(formatRelativePublishTime(null, nowMs), '');
});

console.log(`All ${passed} tests passed.`);
