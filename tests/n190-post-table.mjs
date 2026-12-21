import assert from 'node:assert/strict';
import { isPostRowIncluded, upsertPostRow, postStatus, scriptWordCount, scriptLength, latestRevision, postFilesState, isMyPostContent, buildPostTable } from '../lib/post.js';
let passed = 0;
const test = (n, f) => { f(); passed += 1; };
const r = (id, o) => ({ id, status: 'Editing', channel: 'The Wave', ...o });
test('included', () => {
  assert.equal(isPostRowIncluded(r(1, {})), true);
  assert.equal(isPostRowIncluded(r(1, { status: 'Assign Editor' })), true);
  assert.equal(isPostRowIncluded(r(1, { status: 'Video Review' })), true);
  assert.equal(isPostRowIncluded(r(1, { status: 'Ready to Publish' })), false);
  assert.equal(isPostRowIncluded(null), false);
});
test('upsert', () => {
  const a = r(1, {});
  let list = upsertPostRow([], a);
  assert.equal(list.length, 1);
  list = upsertPostRow(list, { ...a, title: 'X' });
  assert.equal(list[0].title, 'X');
  list = upsertPostRow(list, { ...a, status: 'Ready to Publish' });
  assert.equal(list.length, 0);
});
test('status', () => {
  assert.equal(postStatus(r(1, { status: 'Assign Editor' })), 'assign');
  assert.equal(postStatus(r(1, {})), 'editing');
  assert.equal(postStatus(r(1, { revisions: [{ note: 'x' }] })), 'revision');
  assert.equal(postStatus(r(1, { status: 'Video Review', revisions: [{ note: 'x' }] })), 'review');
});
test('script length and revision', () => {
  assert.equal(scriptWordCount('a b  c'), 3);
  assert.equal(scriptWordCount(''), 0);
  assert.equal(scriptLength({ script: Array(130).fill('w').join(' ') }), '1:00');
  assert.equal(scriptLength({ script: '' }), '');
  assert.equal(latestRevision({ revisions: [{ note: 'A' }, { note: 'B' }] }).note, 'B');
  assert.equal(latestRevision({ revisions: [] }), null);
});
test('files state', () => {
  assert.equal(postFilesState(r(1, {})), 'missing');
  assert.equal(postFilesState(r(1, { files_delivered_at: 'x' })), 'delivered');
  assert.equal(postFilesState(r(1, { files_delivered_at: 'x', files_received_at: 'y' })), 'received');
  assert.equal(postFilesState(r(1, { files_delivered_at: 'x', files_problem_at: 'z' })), 'problem');
});
test('mine', () => {
  assert.equal(isMyPostContent({ full_name: 'Asha' }, r(1, { video_editor: 'Asha' })), true);
  assert.equal(isMyPostContent({ full_name: 'Asha' }, r(1, { data_wrangler: 'Asha' })), true);
  assert.equal(isMyPostContent({ full_name: 'Asha', role_video_editor: true }, r(1, { status: 'Assign Editor' })), true);
  assert.equal(isMyPostContent({ full_name: 'Asha', role_video_editor: true }, r(1, { video_editor: 'Ravi' })), false);
});
test('table order and counts', () => {
  const rows = [
    r(1, { scheduled_publish_time: '2026-12-23T12:00:00Z' }),
    r(2, { scheduled_publish_time: '2026-12-23T04:00:00Z', status: 'Assign Editor' }),
    r(3, { status: 'Video Review' }),
    r(4, { status: 'Published' }),
    r(5, { channel: 'Other', scheduled_publish_time: '2026-12-22T04:00:00Z' }),
  ];
  const t = buildPostTable(rows, {});
  assert.deepEqual(t.rows.map((x) => x.id), [5, 2, 1, 3]);
  assert.deepEqual(t.counts, { total: 4, assign: 1, editing: 2, review: 1 });
  assert.equal(buildPostTable(rows, { channel: 'Other' }).rows.length, 1);
  assert.equal(t.channelCounts.length, 2);
});
console.log(`n190: ${passed} tests passed`);
