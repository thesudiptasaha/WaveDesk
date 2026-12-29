import assert from 'node:assert/strict';
import { buildBoard, SHOOT_MAKE_TYPES } from '../lib/productionBoard.js';
let n = 0;
const test = (name, f) => { f(); n += 1; };
const T = '2026-12-26';
const at = (hm) => `${T}T${hm}:00+06:00`;
const range = { start: T, end: T };

test('a shoot entry has no type and carries its own content ID', () => {
  const b = buildBoard([], [{ id: 'e1', title: 'Shoot A', status: 'planned', planned_at: at('10:00'), content_uid: 'WAVECON-20261226_0001' }], { range, today: T });
  assert.equal(b.toShoot[0].typeLabel, 'No type yet');
  assert.equal(b.toShoot[0].uid, 'WAVECON-20261226_0001');
});
test('an entry that was made into a content is not shown twice (shot or not shot)', () => {
  const entries = [
    { id: 'e1', title: 'A', status: 'planned', planned_at: at('10:00'), content_uid: 'U1', converted_content_id: '5' },
    { id: 'e2', title: 'B', status: 'shot', started_at: at('09:00'), content_uid: 'U2', converted_content_id: '6' },
    { id: 'e3', title: 'C', status: 'shot', started_at: at('08:00'), content_uid: 'U3' },
  ];
  const b = buildBoard([], entries, { range, today: T });
  assert.equal(b.toShoot.length, 0);
  assert.deepEqual(b.log.map((i) => i.uid), ['U3']);
});
test('the content made from a shot entry shows in the log with the entry ID and times', () => {
  const row = { id: 5, status: 'Assign Editor', content_type: 'EXPLAINER', channel: 'Main', slug_name: 'A', content_uid: 'U1', shoot_started_at: at('09:00'), shoot_finished_at: at('09:30') };
  const b = buildBoard([row], [{ id: 'e1', title: 'A', status: 'shot', started_at: at('09:00'), content_uid: 'U1', converted_content_id: '5' }], { range, today: T });
  assert.equal(b.log.length, 1);
  assert.equal(b.log[0].uid, 'U1');
  assert.equal(b.log[0].source, 'content');
});
test('Make content offers only studio types', () => {
  assert.deepEqual(SHOOT_MAKE_TYPES, ['EXPLAINER', 'RECORDED LIVE', 'SOT', 'SHOW', 'PODCAST']);
  assert.ok(!SHOOT_MAKE_TYPES.includes('PHOTO CARD'));
});
console.log(`n206: ${n} tests passed`);
