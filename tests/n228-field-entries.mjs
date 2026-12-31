import test from 'node:test';
import assert from 'node:assert/strict';
import { isUncutLike, defaultSlug, newClip, entryError, buildEntryRow, buildClipRows, editorFollowers, firstLine } from '../lib/fieldEntries.js';

test('uncut-like types', () => {
  assert.equal(isUncutLike('UNCUT'), true);
  assert.equal(isUncutLike('VOX POP'), true);
  assert.equal(isUncutLike('EXPLAINER'), false);
  assert.equal(isUncutLike(undefined), false);
});

test('slug name is never mandatory: title line, else type + person/place', () => {
  assert.equal(defaultSlug({ type: 'UNCUT', title: '  Bridge collapse\nsecond line' }), 'Bridge collapse');
  assert.equal(defaultSlug({ type: 'VOX POP', title: '', place: 'Dhaka Press Club' }), 'Vox Pop - Dhaka Press Club');
  assert.equal(defaultSlug({ type: 'UNCUT', person: 'Mr Rahim', place: 'Rally' }), 'Uncut - Mr Rahim');
  assert.equal(defaultSlug({ type: 'UNCUT' }), 'Uncut');
  assert.equal(defaultSlug({ type: 'VOX POP' }), 'Vox Pop');
  assert.equal(defaultSlug({ type: 'UNCUT', title: 'বন্যার ছবি' }), 'বন্যার ছবি');
  assert.ok(defaultSlug({ type: 'UNCUT', title: 'x'.repeat(200) }).length <= 60);
});

test('entry needs a place, a channel and at least one clip', () => {
  const ok = { place: 'Rally', channel: 'The Wave 24' };
  assert.equal(entryError({ ...ok, place: ' ' }, [newClip('a')]), 'Write the place or event');
  assert.equal(entryError({ ...ok, channel: '' }, [newClip('a')]), 'Choose a channel');
  assert.equal(entryError(ok, []), 'Add at least one clip');
  assert.equal(entryError(ok, [newClip('a')]), '');
  assert.match(entryError(ok, Array.from({ length: 31 }, (_, i) => newClip('c' + i))), /up to 30/);
});

test('entry row and clip rows', () => {
  const e = { place: ' Rally ', channel: 'The Wave 24', multimedia_journalist: 'Rafi', video_editor: '', note: '' };
  const row = buildEntryRow(e, 'org1', 'Rafi', '2026-12-31');
  assert.deepEqual(row, { organization_id: 'org1', entry_date: '2026-12-31', place: 'Rally', channel: 'The Wave 24', multimedia_journalist: 'Rafi', video_editor: null, note: null, created_by: 'Rafi' });
  const rows = buildClipRows({ ...e, video_editor: 'Joy' }, [{ ...newClip('a', 'VOX POP'), person: 'Mr Rahim' }, { ...newClip('b', 'UNCUT'), title: 'Crowd' }], 'E1', { organization_id: 'org1', status: 'Draft' });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].slug_name, 'Vox Pop - Mr Rahim');
  assert.equal(rows[0].title, 'Vox Pop - Mr Rahim');
  assert.equal(rows[1].slug_name, 'Crowd');
  assert.equal(rows[1].field_entry_id, 'E1');
  assert.equal(rows[1].shoot_location, 'Rally');
  assert.equal(rows[1].video_editor, 'Joy');
  assert.equal(rows[1].status, 'Draft');
  assert.equal(rows[1].scheduled_publish_time, undefined);
  assert.equal(firstLine(''), '');
});

test('editor followers: only not-yet-editing contents on the old default', () => {
  const rows = [
    { id: 1, status: 'Draft', video_editor: 'Joy' },
    { id: 2, status: 'Assign Editor', video_editor: 'Joy' },
    { id: 3, status: 'Draft', video_editor: 'Mina' },
    { id: 4, status: 'Editing', video_editor: 'Joy' },
    { id: 5, status: 'Draft', video_editor: '' },
  ];
  assert.deepEqual(editorFollowers(rows, 'Joy').map((r) => r.id), [1, 2]);
  assert.deepEqual(editorFollowers(rows, '').map((r) => r.id), [5]);
});

import { buildDailySummary } from '../lib/dailySummary.js';
import { canMakeFieldEntry } from '../lib/fieldEntries.js';
import { CONTENT_TYPE_CONFIG, getActions, typeHasScript } from '../lib/core.js';
import { typeHasSpeakers } from '../lib/speakers.js';
import { typeLabel } from '../lib/reportTypes.js';

test('who may add an entry', () => {
  assert.equal(canMakeFieldEntry({ active: true, role: 'manager' }), true);
  assert.equal(canMakeFieldEntry({ active: true, role: 'member', role_multimedia_journalist: true }), true);
  assert.equal(canMakeFieldEntry({ active: true, role: 'member' }), false);
  assert.equal(canMakeFieldEntry({ active: false, role: 'owner' }), false);
  assert.equal(canMakeFieldEntry(null), false);
});

test('VOX POP is configured like UNCUT and works the same in the pipeline', () => {
  const u = CONTENT_TYPE_CONFIG.UNCUT;
  const v = CONTENT_TYPE_CONFIG['VOX POP'];
  assert.ok(v);
  for (const k of ['afterScript', 'skipsShoot', 'hasPostStage', 'usesVideoEditor', 'hasScript', 'afterDraft']) assert.equal(v[k], u[k], k);
  assert.deepEqual(v.hiddenCredits, u.hiddenCredits);
  assert.notEqual(v.color.bg, u.color.bg);
  assert.equal(typeHasScript('VOX POP'), false);
  assert.equal(typeHasSpeakers('VOX POP'), true);
  assert.equal(typeLabel('VOX POP'), 'Vox Pop');
  const journalist = { full_name: 'Rafi', role: 'member', active: true, role_multimedia_journalist: true };
  for (const type of ['UNCUT', 'VOX POP']) {
    const draft = { id: 1, content_type: type, status: 'Draft', multimedia_journalist: 'Rafi', video_editor: '' };
    const a = getActions(draft, journalist, {}).find((x) => x.id === 'footage_ready');
    assert.ok(a, type);
    assert.equal(a.to, 'Assign Editor');
    assert.equal(a.allowed, true);
    assert.ok(!a.blocked);
    const noJournalist = getActions({ ...draft, multimedia_journalist: '' }, journalist, {}).find((x) => x.id === 'footage_ready');
    assert.ok(noJournalist.blocked);
    const editing = getActions({ ...draft, status: 'Editing', video_editor: 'Rafi' }, journalist, {});
    assert.ok(!editing.some((x) => x.id === 'reshoot'), 'no Re-Shoot for ' + type);
  }
});

test('Daily Summary: Uncut, Vox Pop and Recorded Live edits are not counted (only the Video Editors work report counts them)', () => {
  const rows = [
    { _src: 'work', kind: 'edit', person: 'Joy', content_type: 'UNCUT' },
    { _src: 'work', kind: 'edit', person: 'Joy', content_type: 'VOX POP' },
    { _src: 'work', kind: 'edit', person: 'Mina', content_type: 'RECORDED LIVE' },
  ];
  const e = buildDailySummary(rows).edits;
  assert.equal(e.total, 0);
  assert.deepEqual(e.types, {});
});

import { summarizeEntries, entryEditorChange, entryCounts, canDeleteFieldEntry } from '../lib/fieldEntries.js';

test('entry list: counts per entry, newest day first', () => {
  const entries = [
    { id: 'E1', entry_date: '2026-12-30', place: 'A', created_at: '2026-12-30T05:00:00Z' },
    { id: 'E2', entry_date: '2026-12-31', place: 'B', created_at: '2026-12-31T05:00:00Z' },
    { id: 'E3', entry_date: '2026-12-31', place: 'C', created_at: '2026-12-31T08:00:00Z' },
  ];
  const clips = [
    { id: 1, field_entry_id: 'E2', status: 'Draft' },
    { id: 2, field_entry_id: 'E2', status: 'Editing' },
    { id: 3, field_entry_id: 'E2', status: 'Published' },
    { id: 4, field_entry_id: 'E1', status: 'Assign Editor' },
    { id: 5, field_entry_id: null, status: 'Draft' },
  ];
  const s = summarizeEntries(entries, clips);
  assert.deepEqual(s.map((e) => e.id), ['E3', 'E2', 'E1']);
  const e2 = s.find((e) => e.id === 'E2');
  assert.deepEqual([e2.total, e2.drafts, e2.editing, e2.published], [3, 1, 1, 1]);
  assert.equal(s.find((e) => e.id === 'E3').total, 0);
  assert.equal(entryCounts(e2), '3 clips, 1 draft, 1 in editing, 1 published');
  assert.equal(entryCounts(s[0]), 'No clips');
  assert.equal(entryCounts({ total: 1, drafts: 0, editing: 0, published: 1 }), '1 clip, 1 published');
  assert.deepEqual(summarizeEntries(null, null), []);
});

test('changing the editor of an entry: only clips on the old editor that are not editing yet follow', () => {
  const clips = [
    { id: 1, status: 'Draft', video_editor: 'Joy' },
    { id: 2, status: 'Editing', video_editor: 'Joy' },
    { id: 3, status: 'Draft', video_editor: 'Mina' },
  ];
  assert.deepEqual(entryEditorChange(clips, 'Joy'), { ids: [1], kept: 2 });
  assert.deepEqual(entryEditorChange([], 'Joy'), { ids: [], kept: 0 });
});

test('who may delete an entry', () => {
  assert.equal(canDeleteFieldEntry({ active: true, role: 'owner' }), true);
  assert.equal(canDeleteFieldEntry({ active: true, role: 'manager' }), true);
  assert.equal(canDeleteFieldEntry({ active: true, role_producer: true }), false);
  assert.equal(canDeleteFieldEntry({ active: false, role: 'owner' }), false);
});
