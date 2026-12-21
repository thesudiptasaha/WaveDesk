import assert from 'node:assert/strict';
import { toBnDigits, dayKey, formatBnDay, formatBnTime, formatBnWhen, reportRangeBounds, presetRange, wordsToDuration, formatClock, reportPeople, buildWorkReport } from '../lib/workReport.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
}
const addDays = (ymd, n) => new Date(Date.UTC(...ymd.split('-').map((x, i) => (i === 1 ? Number(x) - 1 : Number(x))), 0) + n * 86400000).toISOString().slice(0, 10);

test('Bengali digits, day and time', () => {
  assert.equal(toBnDigits(12), '১২');
  assert.equal(formatBnDay('2026-12-13'), '১৩ ডিসেম্বর ২০২৬');
  assert.equal(formatBnTime('2026-12-13T11:35:09Z'), 'বিকাল ৫:৩৫');
  assert.equal(formatBnTime('2026-12-13T18:05:00Z'), 'রাত ১২:০৫');
  assert.equal(formatBnTime(''), '—');
});

test('day key uses Dhaka time', () => {
  assert.equal(dayKey('2026-12-13T20:30:00Z'), '2026-12-14');
  assert.equal(dayKey('2026-12-13T17:59:00Z'), '2026-12-13');
  assert.equal(dayKey('bad'), '');
});

test('when shows the date only if the day differs', () => {
  assert.equal(formatBnWhen('2026-12-13T11:35:00Z', '2026-12-13'), 'বিকাল ৫:৩৫');
  assert.equal(formatBnWhen('2026-12-13T11:35:00Z', '2026-12-12'), '১৩ ডিসেম্বর ২০২৬, বিকাল ৫:৩৫');
  assert.equal(formatBnWhen(null, '2026-12-12'), '—');
});

test('range bounds and presets', () => {
  assert.deepEqual(reportRangeBounds('2026-12-13', '2026-12-14', addDays), { from: '2026-12-13T00:00:00+06:00', to: '2026-12-15T00:00:00+06:00' });
  assert.deepEqual(presetRange('yesterday', '2026-12-21', addDays), { start: '2026-12-20', end: '2026-12-20' });
  assert.deepEqual(presetRange('last7', '2026-12-21', addDays), { start: '2026-12-15', end: '2026-12-21' });
  assert.deepEqual(presetRange('thisMonth', '2026-12-21', addDays), { start: '2026-12-01', end: '2026-12-21' });
  assert.deepEqual(presetRange('lastMonth', '2026-01-05', addDays), { start: '2025-12-01', end: '2025-12-31' });
});

const rows = [
  { kind: 'script', person: 'Rima', content_id: '1', content_uid: 'W-1', slug_name: 'ONE', content_type: 'EXPLAINER', event_at: '2026-12-13T11:00:00Z', approved_at: '2026-12-13T14:00:00Z', approved_by: 'Boss' },
  { kind: 'script', person: 'Rima', content_id: '2', content_uid: 'W-2', slug_name: 'TWO', content_type: 'SOT', event_at: '2026-12-13T09:00:00Z' },
  { kind: 'script', person: 'Rima', content_id: '3', content_uid: 'W-3', slug_name: 'THREE', content_type: 'SOT', event_at: '2026-12-14T09:00:00Z' },
  { kind: 'script', person: 'Sara', content_id: '4', content_uid: 'W-4', slug_name: 'FOUR', content_type: 'SOT', event_at: '2026-12-14T09:00:00Z' },
  { kind: 'edit', person: 'Shovon', content_id: '1', content_uid: 'W-1', slug_name: 'ONE', content_type: 'EXPLAINER', event_at: '2026-12-14T10:00:00Z', shorts_count: 2 },
  { kind: 'edit', person: 'Shovon', content_id: '5', content_uid: 'W-5', slug_name: 'FIVE', content_type: 'UNCUT', event_at: '2026-12-14T11:00:00Z', shorts_count: 0, script_words: 260 },
  { kind: 'edit', person: 'Shovon', content_id: '6', content_uid: 'W-6', slug_name: 'SIX', content_type: 'SHOW', event_at: '2026-12-15T11:00:00Z', shorts_count: 1 },
  { kind: 'edit', person: '  ', content_id: '7', content_uid: 'W-7', slug_name: 'SEVEN', content_type: 'EXPLAINER', event_at: '2026-12-15T12:00:00Z' },
];

test('duration from script words', () => {
  assert.deepEqual(wordsToDuration(130), { seconds: 60, label: '1:00' });
  assert.equal(wordsToDuration(65).label, '0:30');
  assert.equal(wordsToDuration(0).label, '');
  assert.equal(formatClock(138), '2:18');
  assert.equal(formatClock(3725), '1:02:05');
});

test('writer report: per person, per day, in time order', () => {
  const r = buildWorkReport(rows, 'writers');
  assert.equal(r.totals.total, 4);
  const rima = r.people.find((p) => p.name === 'Rima');
  assert.equal(rima.total, 3);
  assert.equal(rima.days.length, 2);
  assert.equal(rima.days[0].day, '2026-12-13');
  assert.deepEqual(rima.days[0].items.map((i) => i.uid), ['W-2', 'W-1']);
  assert.equal(rima.days[0].items[1].approvedBy, 'Boss');
  assert.equal(rima.reels, 0);
});

test('editor report: buckets and reels, empty name becomes Unknown', () => {
  const r = buildWorkReport(rows, 'editors');
  const s = r.people.find((p) => p.name === 'Shovon');
  assert.deepEqual(s.types, { EXPLAINER: 1, UNCUT: 1, SHOW: 1 });
  assert.deepEqual(r.typeKeys.slice().sort(), ['EXPLAINER', 'SHOW', 'UNCUT']);
  assert.equal(s.reels, 3);
  assert.equal(s.total, 3);
  assert.ok(r.people.some((p) => p.name === 'Unknown'));
  assert.equal(r.totals.reels, 3);
});

test('every content type has a column and each row has its duration', () => {
  const r = buildWorkReport(rows, 'writers');
  assert.ok(r.typeKeys.length >= 1);
  assert.equal(Object.values(r.totals.types).reduce((a, b) => a + b, 0), r.totals.total);
  const e = buildWorkReport(rows, 'editors').people.find((p) => p.name === 'Shovon');
  const uncut = e.days.flatMap((d) => d.items).find((i) => i.uid === 'W-5');
  assert.equal(uncut.durationLabel, '2:00');
  assert.equal(e.seconds, 120);
});

test('picking people filters; empty pick means everybody', () => {
  assert.equal(buildWorkReport(rows, 'writers', ['Sara']).totals.total, 1);
  assert.equal(buildWorkReport(rows, 'writers', []).totals.total, 4);
  assert.deepEqual(reportPeople(rows, 'writers'), [{ name: 'Rima', count: 3 }, { name: 'Sara', count: 1 }]);
});

console.log(`All ${passed} tests passed.`);
