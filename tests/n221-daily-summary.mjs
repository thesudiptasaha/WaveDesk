import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDailySummary } from '../lib/dailySummary.js';

const CH = ['The Wave 24', 'The Wave World', 'The Wave Money', 'The Wave Sports', 'The Wave Faith', 'The Wave Life', 'The Wave Glam'];
const rows = [
  { _src: 'work', kind: 'script', person: 'Rima', content_type: 'EXPLAINER' },
  { _src: 'work', kind: 'script', person: 'Rima', content_type: 'PACKAGE' },
  { _src: 'work', kind: 'script', person: 'Sara', content_type: 'EXPLAINER' },
  { _src: 'work', kind: 'script', person: 'Sara', content_type: 'LIVE' },
  { _src: 'work', kind: 'script', person: 'Sara', content_type: 'RECORDED LIVE' },
  { _src: 'work', kind: 'script', person: 'Sara', content_type: 'SOT' },
  { _src: 'work', kind: 'edit', person: 'Joy', content_type: 'SOT' },
  { _src: 'work', kind: 'edit', person: 'Joy', content_type: 'RECORDED LIVE' },
  { _src: 'work', kind: 'edit', person: 'Joy', content_type: 'RECORDED LIVE' },
  { _src: 'work', kind: 'edit', person: ' ', content_type: 'EXPLAINER' },
  { _src: 'shot', content_type: 'EXPLAINER', presenter: 'Anika' },
  { _src: 'shot', content_type: 'EXPLAINER', presenter: 'Anika, Nabil' },
  { _src: 'shot', content_type: 'LIVE', presenter: 'Nabil' },
  { _src: 'shot', content_type: 'RECORDED LIVE', presenter: ' ' },
  { _src: 'shot', content_type: 'PACKAGE', voice_artist: 'Rina', presenter: 'Ignored' },
  { _src: 'shot', content_type: 'SHOW', presenter: 'Anika' },
  { _src: 'shot', content_type: 'PODCAST', presenter: 'Mina' },
  { _src: 'shot', content_type: 'SOT', presenter: 'Nobody' },
  { _src: 'pub', content_type: 'EXPLAINER', channel: 'The Wave 24' },
  { _src: 'pub', content_type: 'PACKAGE', channel: 'The Wave 24' },
  { _src: 'pub', content_type: 'LIVE', channel: 'The Wave Faith' },
  { _src: 'pub', content_type: 'RECORDED LIVE', channel: 'The Wave Faith' },
  { _src: 'pub', content_type: 'SOT', channel: 'The Wave Faith' },
  { _src: 'pub', content_type: 'EXPLAINER', channel: 'Old Page' },
];
test('table 1: only Explainer and Package scripts', () => {
  const s = buildDailySummary(rows, CH).scripts;
  assert.equal(s.total, 3);
  assert.deepEqual(s.types, { EXPLAINER: 2, PACKAGE: 1 });
  assert.deepEqual(s.typeKeys, []);
  assert.deepEqual(s.hiddenKeys, ['EXPLAINER', 'PACKAGE']);
  assert.deepEqual(s.people.map((p) => [p.name, p.total]), [['Rima', 2], ['Sara', 1]]);
});
test('table 2: Explainer, Package, Live with Recorded Live together, Show and Podcast, one table (SOT not counted)', () => {
  const sh = buildDailySummary(rows, CH).shots;
  assert.deepEqual(sh.rows.map((x) => [x.key, x.count]), [['EXPLAINER', 2], ['PACKAGE', 1], ['LIVE', 2], ['SHOW', 1], ['PODCAST', 1]]);
  assert.equal(sh.total, 7);
});
test('table 3: Recorded Live, Uncut and Vox Pop edits are left out', () => {
  const e = buildDailySummary(rows, CH).edits;
  assert.equal(e.total, 2);
  assert.deepEqual(e.people.map((p) => p.name).sort(), ['Joy', 'Unknown']);
  assert.deepEqual(e.types, { SOT: 1, EXPLAINER: 1 });
  assert.deepEqual(e.typeKeys, ['SOT']);
  assert.deepEqual(e.hiddenKeys, ['EXPLAINER']);
});
test('table 4: one row per page, only the four types, extra page names added at the end', () => {
  const p = buildDailySummary(rows, CH).published;
  assert.equal(p.channels.length, 8);
  assert.deepEqual(p.channels.slice(0, 7).map((c) => c.name), CH);
  assert.equal(p.channels.find((c) => c.name === 'The Wave 24').count, 2);
  assert.equal(p.channels.find((c) => c.name === 'The Wave Faith').count, 2);
  assert.equal(p.channels.find((c) => c.name === 'The Wave Glam').count, 0);
  assert.equal(p.channels.find((c) => c.name === 'Old Page').count, 1);
  assert.equal(p.total, 5);
});
test('empty input', () => {
  const e = buildDailySummary([], CH);
  assert.equal(e.empty, true);
  assert.equal(e.published.channels.length, 7);
  assert.equal(buildDailySummary(null).empty, true);
  assert.equal(buildDailySummary(rows, CH).empty, false);
});

test('presenters and voice artists table', () => {
  const p = buildDailySummary(rows, CH).people;
  assert.deepEqual(p.rows.map((x) => [x.name, x.presenter, x.voice]), [['Anika', 3, 0], ['Nabil', 2, 0], ['Mina', 1, 0], ['Rina', 0, 1]]);
  assert.equal(p.presenterTotal, 6);
  assert.equal(p.voiceTotal, 1);
  assert.deepEqual(buildDailySummary([], CH).people.rows, []);
});
