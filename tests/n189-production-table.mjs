import assert from 'node:assert/strict';
import { dhakaDay, shootStatus, buildDayTable } from '../lib/productionTable.js';
let passed = 0;
const test = (n, f) => { f(); passed += 1; };
const D = '2026-12-22';
const r = (id, o) => ({ id, status: 'Ready for Shoot', channel: 'The Wave', ...o });
test('dhakaDay', () => { assert.equal(dhakaDay('2026-12-22T20:00:00Z'), '2026-12-23'); assert.equal(dhakaDay(''), ''); });
test('status', () => {
  assert.equal(shootStatus(r(1, {})), 'waiting');
  assert.equal(shootStatus(r(1, { status: 'Shooting' })), 'shooting');
  assert.equal(shootStatus(r(1, { status: 'Editing', files_delivered_at: 'x' })), 'shot');
  assert.equal(shootStatus(r(1, { status: 'Editing' })), 'files');
  assert.equal(shootStatus(r(1, { status: 'Editing', files_problem_at: 'x' })), 'problem');
  assert.equal(shootStatus(r(1, { status: 'Draft' })), 'notready');
  assert.equal(shootStatus(r(1, { status: 'Re-Shoot' })), 'reshoot');
});
test('today: bands and order by planned time', () => {
  const rows = [
    r('b', { shoot_planned_at: '2026-12-22T08:00:00Z' }),
    r('a', { shoot_planned_at: '2026-12-22T04:00:00Z' }),
    r('n', {}),
    r('o', { shoot_planned_at: '2026-12-20T04:00:00Z' }),
    r('f', { status: 'Editing', shoot_started_at: '2026-12-20T04:00:00Z' }),
  ];
  const t = buildDayTable(rows, { day: D, today: D, actor: null });
  assert.deepEqual(t.bands.day.map((x) => x.id), ['a', 'b']);
  assert.deepEqual(t.bands.notime.map((x) => x.id), ['n']);
  assert.deepEqual(t.bands.overdue.map((x) => x.id), ['o']);
  assert.deepEqual(t.bands.followup.map((x) => x.id), ['f']);
});
test('other day: only that day and no-time', () => {
  const rows = [r('a', { shoot_planned_at: '2026-12-24T04:00:00Z' }), r('b', { shoot_planned_at: '2026-12-22T04:00:00Z' }), r('n', {}), r('f', { status: 'Editing', shoot_started_at: '2026-12-20T04:00:00Z' })];
  const t = buildDayTable(rows, { day: '2026-12-24', today: D, actor: null });
  assert.deepEqual(t.bands.day.map((x) => x.id), ['a']);
  assert.deepEqual(t.bands.notime.map((x) => x.id), ['n']);
  assert.equal(t.bands.followup.length + t.bands.overdue.length, 0);
});
test('channel filter, dropped hidden, a draft with a plan is in the day', () => {
  const rows = [r('a', { shoot_planned_at: '2026-12-22T04:00:00Z', channel: 'X' }), r('b', { shoot_planned_at: '2026-12-22T05:00:00Z' }), r('d', { status: 'Dropped', shoot_planned_at: '2026-12-22T05:00:00Z' }), r('g', { status: 'Draft', shoot_planned_at: '2026-12-22T06:00:00Z' })];
  const t = buildDayTable(rows, { day: D, today: D, actor: null, channel: 'X' });
  assert.deepEqual(t.bands.day.map((x) => x.id), ['a']);
  assert.equal(buildDayTable(rows, { day: D, today: D, actor: null }).bands.day.length, 3);
});
console.log(`n189-production-table: ${passed} tests passed`);
