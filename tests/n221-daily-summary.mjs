import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDailySummary } from '../lib/dailySummary.js';

const rows = [
  { _src: 'work', kind: 'script', person: 'Rima', content_type: 'SOT' },
  { _src: 'work', kind: 'script', person: 'Rima', content_type: 'EXPLAINER' },
  { _src: 'work', kind: 'script', person: 'Sara', content_type: 'SOT' },
  { _src: 'work', kind: 'edit', person: 'Joy', content_type: 'SOT' },
  { _src: 'work', kind: 'edit', person: ' ', content_type: '' },
  { _src: 'shot', content_type: 'EXPLAINER' },
  { _src: 'shot', content_type: 'EXPLAINER' },
  { _src: 'shot', content_type: 'LIVE' },
  { _src: 'shot', content_type: 'PACKAGE' },
  { _src: 'pub', content_type: 'SOT' },
  { _src: 'pub', content_type: 'SOT' },
  { _src: 'pub', content_type: 'PACKAGE' },
];
test('table 1: scripts by type and by writer', () => {
  const s = buildDailySummary(rows).scripts;
  assert.equal(s.total, 3);
  assert.deepEqual(s.typeKeys, ['SOT', 'EXPLAINER']);
  assert.deepEqual(s.people.map((p) => [p.name, p.total]), [['Rima', 2], ['Sara', 1]]);
  assert.deepEqual(s.people[0].types, { SOT: 1, EXPLAINER: 1 });
});
test('table 2: video shoots (Explainer, Live, Recorded Live) and Package audio', () => {
  const sh = buildDailySummary(rows).shots;
  assert.deepEqual(sh.video, [{ key: 'EXPLAINER', count: 2 }, { key: 'LIVE', count: 1 }, { key: 'RECORDED LIVE', count: 0 }]);
  assert.equal(sh.videoTotal, 3);
  assert.equal(sh.audio, 1);
});
test('table 3: edits by editor, blank name and type are handled', () => {
  const e = buildDailySummary(rows).edits;
  assert.equal(e.total, 2);
  assert.deepEqual(e.people.map((p) => p.name).sort(), ['Joy', 'Unknown']);
  assert.ok(e.typeKeys.includes('OTHER'));
});
test('table 4: published by type', () => {
  const p = buildDailySummary(rows).published;
  assert.equal(p.total, 3);
  assert.deepEqual(p.types, { SOT: 2, PACKAGE: 1 });
});
test('empty input', () => {
  assert.equal(buildDailySummary([]).empty, true);
  assert.equal(buildDailySummary(null).empty, true);
  assert.equal(buildDailySummary(rows).empty, false);
});
