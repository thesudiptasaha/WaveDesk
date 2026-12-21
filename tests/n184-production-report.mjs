import assert from 'node:assert/strict';
import { buildProductionReport, formatDayShort } from '../lib/productionReport.js';

let passed = 0;
const test = (n, fn) => { fn(); passed += 1; };
const addDays = (ymd, n) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
};
const rows = [
  { kind: 'shot', channel: 'Wave', content_type: 'EXPLAINER', event_at: '2026-12-10T05:00:00Z' },
  { kind: 'script', channel: 'Wave', content_type: 'EXPLAINER', event_at: '2026-12-10T06:00:00Z' },
  { kind: 'shot', channel: 'Sports', content_type: 'LIVE', event_at: '2026-12-12T05:00:00Z' },
  { kind: 'audio', channel: 'Wave', content_type: 'EXPLAINER', event_at: '2026-12-12T18:30:00Z' },
  { kind: 'other', channel: 'Wave', content_type: 'X', event_at: '2026-12-11T05:00:00Z' },
];

test('totals and days', () => {
  const r = buildProductionReport(rows, '2026-12-10', '2026-12-12', addDays);
  assert.deepEqual(r.totals, { shot: 2, audio: 1, script: 1 });
  assert.equal(r.days.length, 3);
  assert.deepEqual(r.days[0], { day: '2026-12-10', shot: 1, audio: 0, script: 1 });
  assert.deepEqual(r.days[1], { day: '2026-12-11', shot: 0, audio: 0, script: 0 });
});
test('Dhaka day: 18:30 UTC is the next day', () => {
  const r = buildProductionReport(rows, '2026-12-10', '2026-12-13', addDays);
  assert.equal(r.days.find((d) => d.day === '2026-12-13').audio, 1);
});
test('channels and types sorted by total', () => {
  const r = buildProductionReport(rows, '2026-12-10', '2026-12-13', addDays);
  assert.deepEqual(r.channels.map((c) => c.name), ['Wave', 'Sports']);
  assert.deepEqual(r.types.map((c) => c.name), ['EXPLAINER', 'LIVE']);
});
test('empty and bad range', () => {
  const r = buildProductionReport([], '2026-12-10', '2026-12-10', addDays);
  assert.equal(r.days.length, 1);
  assert.deepEqual(r.totals, { shot: 0, audio: 0, script: 0 });
  assert.equal(buildProductionReport(rows, '2026-12-12', '2026-12-10', addDays).days.length, 0);
});
test('day label', () => {
  assert.equal(formatDayShort('2026-12-21'), 'Mon 21 Dec');
  assert.equal(formatDayShort(''), '');
});
console.log(`n184-production-report: ${passed} tests passed`);
