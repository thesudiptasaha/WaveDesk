import assert from 'node:assert/strict';
import { canSeeWritersPage, isWriterRowIncluded, upsertWriterRow, returnEntry, approvalEntry, writerStage, writerWordCount, writerLength, isMyScript, buildWriterTable } from '../lib/writers.js';
import { scriptWordCount } from '../lib/post.js';
let passed = 0;
const test = (n, f) => { f(); passed += 1; };
const NOW = new Date('2026-12-22T12:00:00Z').getTime();
const r = (id, o) => ({ id, status: 'Draft', content_type: 'EXPLAINER', channel: 'The Wave', writer: 'Asha', audit_log: [], ...o });
const st = (from, to, extra) => ({ kind: 'status', from, to, actor: 'Boss', time: '2026-12-20T10:00:00Z', note: '', ...extra });

test('who sees the page', () => {
  assert.equal(canSeeWritersPage({ active: true, role_research_script_writer: true }), true);
  assert.equal(canSeeWritersPage({ active: true, role: 'manager' }), false);
  assert.equal(canSeeWritersPage({ active: false, role_research_script_writer: true }), false);
  assert.equal(canSeeWritersPage(null), false);
});
test('included rows', () => {
  assert.equal(isWriterRowIncluded(r(1, {})), true);
  assert.equal(isWriterRowIncluded(r(1, { content_type: 'UNCUT' })), false);
  assert.equal(isWriterRowIncluded(r(1, { content_type: 'PHOTO CARD', status: 'Requested' })), false);
  assert.equal(isWriterRowIncluded(r(1, { status: 'On Hold' })), false);
  assert.equal(isWriterRowIncluded(r(1, { status: 'Dropped' })), false);
  assert.equal(isWriterRowIncluded(r(1, { status: 'Editing' })), true);
});
test('upsert', () => {
  const a = r(1, {});
  let list = upsertWriterRow([], a);
  assert.equal(list.length, 1);
  list = upsertWriterRow(list, { ...a, title: 'X' });
  assert.equal(list[0].title, 'X');
  list = upsertWriterRow(list, { ...a, status: 'On Hold' });
  assert.equal(list.length, 0);
});
test('returned, approved, stage', () => {
  const ret = r(1, { audit_log: [st('', 'Draft', { note: 'Created' }), st('Draft', 'Script Submitted'), st('Script Submitted', 'Draft', { note: 'Too long' })] });
  assert.equal(returnEntry(ret).note, 'Too long');
  assert.equal(writerStage(ret), 'returned');
  assert.equal(writerStage(r(2, { audit_log: [st('', 'Draft', { note: 'Created' })] })), 'draft');
  assert.equal(writerStage(r(3, { status: 'Script Submitted' })), 'waiting');
  const ok = r(4, { status: 'Ready for Shoot', audit_log: [st('Script Submitted', 'Ready for Shoot', { actor: 'Boss' })] });
  assert.equal(approvalEntry(ok).actor, 'Boss');
  assert.equal(writerStage(ok), 'approved');
  assert.equal(returnEntry(ok), null);
  // returned once, then submitted and approved: no longer returned
  assert.equal(writerStage(r(5, { status: 'Draft', audit_log: [st('Script Submitted', 'Draft'), st('Draft', 'Script Submitted'), st('Script Submitted', 'Draft', { note: 'again' })] })), 'returned');
});
test('words and length', () => {
  assert.equal(writerWordCount('<p>a b</p><p>c</p>'), 3);
  assert.equal(writerWordCount(''), 0);
  assert.equal(writerWordCount(null), 0);
  assert.equal(writerLength({ script: '' }), '');
  assert.equal(writerLength({ script: Array(130).fill('w').join(' ') }), '1:00');
  assert.equal(scriptWordCount('<p>a b</p><p>c</p>'), 3);
});
test('mine', () => {
  assert.equal(isMyScript({ full_name: 'Asha' }, r(1, {})), true);
  assert.equal(isMyScript({ full_name: 'Bina' }, r(1, {})), false);
  assert.equal(isMyScript(null, r(1, {})), false);
});
test('table: mine/all, stages, order, old approved', () => {
  const me = { full_name: 'Asha' };
  const rows = [
    r(1, { scheduled_publish_time: '2026-12-23T10:00:00Z' }),
    r(2, { status: 'Script Submitted', scheduled_publish_time: '2026-12-23T08:00:00Z' }),
    r(3, { writer: 'Bina' }),
    r(4, { audit_log: [st('Script Submitted', 'Draft', { note: 'Fix' })] }),
    r(5, { status: 'Editing', updated_at: '2026-12-21T10:00:00Z' }),
    r(6, { status: 'Editing', updated_at: '2026-11-01T10:00:00Z' }),
    r(7, { content_type: 'UNCUT' }),
  ];
  const mine = buildWriterTable(rows, { actor: me, tab: 'mine', nowMs: NOW });
  assert.deepEqual(mine.rows.map((x) => x.id), [4, 1, 2, 5]);
  assert.deepEqual(mine.counts, { all: 4, returned: 1, draft: 1, waiting: 1, approved: 1 });
  const all = buildWriterTable(rows, { actor: me, tab: 'all', nowMs: NOW });
  assert.equal(all.rows.length, 5);
  const onlyWaiting = buildWriterTable(rows, { actor: me, tab: 'mine', stage: 'waiting', nowMs: NOW });
  assert.deepEqual(onlyWaiting.rows.map((x) => x.id), [2]);
});
console.log(`n196 writers: ${passed} passed`);
