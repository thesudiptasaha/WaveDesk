import test from 'node:test';
import assert from 'node:assert/strict';
import { buildContentSummary, buildDailySummary } from '../lib/dailySummary.js';

const CH = ['The Wave 24', 'The Wave World', 'The Wave Money', 'The Wave Sports', 'The Wave Faith', 'The Wave Life', 'The Wave Glam'];
const rows = [
  { _src: 'work', kind: 'script', person: 'Rima', content_type: 'EXPLAINER' },
  { _src: 'shot', content_type: 'EXPLAINER', presenter: 'Anika' },
  { _src: 'pub', content_type: 'EXPLAINER', channel: 'The Wave 24' },
  { _src: 'prev', content_type: 'EXPLAINER', channel: 'The Wave 24' },
  { _src: 'prev', content_type: 'LIVE', channel: 'The Wave 24' },
  { _src: 'prev', content_type: 'PACKAGE', channel: 'The Wave Money' },
  { _src: 'prev', content_type: 'RECORDED LIVE', channel: 'The Wave Glam' },
  { _src: 'prev', content_type: 'SOT', channel: 'The Wave 24' },
  { _src: 'prev', content_type: 'EXPLAINER', channel: ' ' },
];

test('the Daily Summary part is the same as the Daily Summary report; previous rows never leak into it', () => {
  const c = buildContentSummary(rows, CH);
  const d = buildDailySummary(rows, CH);
  assert.deepEqual(c.scripts, d.scripts);
  assert.deepEqual(c.shots, d.shots);
  assert.deepEqual(c.people, d.people);
  assert.deepEqual(c.edits, d.edits);
  assert.deepEqual(c.published, d.published);
  assert.equal(c.published.total, 1);
});

test('previous day: only Explainer, Package, Live and Recorded Live, one row per channel', () => {
  const p = buildContentSummary(rows, CH).previous;
  assert.equal(p.total, 5);
  assert.deepEqual(p.typeKeys, ['EXPLAINER', 'PACKAGE', 'LIVE', 'RECORDED LIVE']);
  const by = Object.fromEntries(p.channels.map((c) => [c.name, c]));
  assert.equal(by['The Wave 24'].count, 2);
  assert.deepEqual(by['The Wave 24'].types, { EXPLAINER: 1, LIVE: 1 });
  assert.equal(by['The Wave Money'].types.PACKAGE, 1);
  assert.equal(by['The Wave Glam'].types['RECORDED LIVE'], 1);
  assert.equal(by['No channel'].count, 1);
  assert.equal(p.channels.length, 8);
});

test('empty only when both the day and the previous day have nothing', () => {
  assert.equal(buildContentSummary([], CH).empty, true);
  assert.equal(buildContentSummary([{ _src: 'prev', content_type: 'EXPLAINER', channel: 'The Wave 24' }], CH).empty, false);
  assert.equal(buildContentSummary(null, CH).previous.channels.length, 7);
});
