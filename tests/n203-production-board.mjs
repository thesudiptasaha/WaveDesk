import assert from 'node:assert/strict';
import { buildBoard, boardRange, shootGroup, canManageShoots, contentPrefillFromEntry } from '../lib/productionBoard.js';
let passed = 0;
const test = (n, f) => { f(); passed += 1; };
const add = (ymd, n) => { const d = new Date(`${ymd}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const T = '2026-12-26';
const at = (ymd, hm) => `${ymd}T${hm}:00+06:00`;
const c = (id, o) => ({ id, status: 'Ready for Shoot', content_type: 'EXPLAINER', channel: 'Main', slug_name: `S${id}`, ...o });
const rows = [
  c(1, { shoot_planned_at: at(T, '10:00') }),
  c(2, { shoot_planned_at: at('2026-12-20', '09:00') }),
  c(3, { shoot_planned_at: at('2026-12-30', '09:00') }),
  c(4, {}),
  c(5, { status: 'Editing', content_type: 'EXPLAINER', shoot_started_at: at(T, '09:00'), files_delivered_at: at(T, '12:00') }),
  c(6, { status: 'Editing', shoot_started_at: at('2026-12-25', '09:00') }),
  c(7, { status: 'Editing', shoot_started_at: at('2026-12-10', '09:00'), files_delivered_at: at('2026-12-10', '12:00') }),
  c(8, { status: 'Dropped', shoot_planned_at: at(T, '11:00') }),
  c(9, { shoot_planned_at: at('2026-12-18', '09:00') }),
];
const entries = [
  { id: 'e1', kind: 'audition', title: 'Audition', status: 'planned', planned_at: at(T, '08:00'), presenter_id: 'm1' },
  { id: 'e2', kind: 'test', title: 'Test', status: 'shot', started_at: at(T, '07:00'), producer_id: 'm2' },
  { id: 'e3', kind: 'other', title: 'Gone', status: 'cancelled', planned_at: at(T, '07:00') },
];
const team = [{ id: 'm1', full_name: 'Rina' }, { id: 'm2', full_name: 'Karim' }];
const range = { start: T, end: T };

test('to-shoot order: today, older (earliest first), future, no time', () => {
  const b = buildBoard(rows, entries, { range, today: T, team });
  assert.deepEqual(b.toShoot.map((i) => i.key), ['e:e1', 'c:1', 'c:9', 'c:2', 'c:3', 'c:4']);
  assert.deepEqual(b.toShoot.map((i) => i.group), ['today', 'today', 'older', 'older', 'future', 'notime']);
});
test('log numbered, in shot order, with type counts; follow-up only before the range', () => {
  const b = buildBoard(rows, entries, { range, today: T, team });
  assert.deepEqual(b.log.map((i) => [i.no, i.key]), [[1, 'e:e2'], [2, 'c:5']]);
  assert.deepEqual(b.typeCounts, [{ label: 'EXPLAINER', count: 1 }, { label: 'No type yet', count: 1 }]);
  assert.deepEqual(b.followup.map((i) => i.key), ['c:6']);
});
test('a longer range moves content from follow-up to the log; dropped and cancelled never show', () => {
  const b = buildBoard(rows, entries, { range: boardRange('last7', T, null, add), today: T, team });
  assert.deepEqual(b.log.map((i) => i.key), ['c:6', 'e:e2', 'c:5']);
  assert.equal(b.followup.length, 0);
  const all = [...b.toShoot, ...b.log, ...b.followup].map((i) => i.key);
  assert.ok(!all.includes('c:8') && !all.includes('e:e3'));
  assert.equal(new Set(all).size, all.length);
});
test('crew columns of an entry come from member ids; channel filter hides entries', () => {
  const b = buildBoard(rows, entries, { range, today: T, team });
  const e1 = b.toShoot.find((i) => i.key === 'e:e1');
  assert.equal(e1.crew.presenter, 'Rina');
  assert.equal(b.log[0].crew.producer, 'Karim');
  const ch = buildBoard(rows, entries, { range, today: T, team, channel: 'Main' });
  assert.ok(!ch.toShoot.some((i) => i.source === 'entry'));
});
test('presets, groups, permission, prefill', () => {
  assert.deepEqual(boardRange('yesterday', T, null, add), { start: '2026-12-25', end: '2026-12-25' });
  assert.deepEqual(boardRange('custom', T, { start: '2026-12-01', end: '2026-12-05' }, add), { start: '2026-12-01', end: '2026-12-05' });
  assert.equal(shootGroup('', T), 'notime');
  assert.equal(canManageShoots({ role: 'manager' }), true);
  assert.equal(canManageShoots({ role_camera_operator: true }), true);
  assert.equal(canManageShoots({ role_research_script_writer: true }), false);
  assert.equal(canManageShoots({ role: 'owner', active: false }), false);
  assert.equal(contentPrefillFromEntry({ title: 'T', presenter_id: 'm1', location: 'Studio' }, team).presenter_name, 'Rina');
});
console.log(`n203: ${passed} tests passed`);
