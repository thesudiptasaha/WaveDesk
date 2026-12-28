import assert from 'node:assert/strict';
import { canSeeProductionPage } from '../lib/core.js';
import {
  isProductionEligibleType,
  isProductionRowIncluded,
  isMyProductionContent,
  groupProductionRows,
  upsertProductionRow,
  formatShootDuration,
} from '../lib/production.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

test('eligibility predicate: 5 shoot video types in (Package since N219), others out', () => {
  for (const t of ['EXPLAINER', 'PACKAGE', 'RECORDED LIVE', 'SOT', 'SHOW']) {
    assert.equal(isProductionEligibleType(t), true, `${t} should be eligible`);
  }
  for (const t of ['UNCUT', 'LIVE', 'PHOTO CARD', '', null, undefined]) {
    assert.equal(isProductionEligibleType(t), false, `${t} should NOT be eligible`);
  }
});

test('canSeeProductionPage mirrors crew roles + Owner/Manager', () => {
  assert.equal(canSeeProductionPage({ role: 'owner', active: true }), true);
  assert.equal(canSeeProductionPage({ role: 'manager', active: true }), true);
  assert.equal(canSeeProductionPage({ role: 'general', active: true, role_camera_operator: true }), true);
  assert.equal(canSeeProductionPage({ role: 'general', active: true, role_data_wrangler: true }), true);
  assert.equal(canSeeProductionPage({ role: 'general', active: true, role_presenter: true }), true);
  assert.equal(canSeeProductionPage({ role: 'general', active: true, role_video_editor: true }), false);
  assert.equal(canSeeProductionPage({ role: 'general', active: false, role_camera_operator: true }), false);
  assert.equal(canSeeProductionPage(null), false);
});

test('Published, Dropped, and On Hold never appear', () => {
  const now = new Date('2026-12-19T10:00:00Z');
  for (const status of ['Published', 'Dropped', 'On Hold']) {
    const row = {
      id: 1,
      content_type: 'EXPLAINER',
      status,
      shoot_started_at: '2026-12-19T08:00:00Z',
      files_problem_at: '2026-12-19T09:00:00Z',
    };
    assert.equal(isProductionRowIncluded(row, now), false, `${status} must never be included`);
  }
});

test('Asia/Dhaka day boundary: 23:30 UTC (05:30 Dhaka next day) vs 17:30 UTC (23:30 Dhaka prev day)', () => {
  // Now is 2026-12-19 00:30 Asia/Dhaka = 2026-12-18T18:30:00Z
  const now = new Date('2026-12-18T18:30:00Z');
  const shotAfterMidnightDhaka = {
    id: 10,
    content_type: 'SOT',
    status: 'Assign Editor',
    shoot_started_at: '2026-12-18T18:10:00Z', // 00:10 Dhaka on 2026-12-19 (TODAY)
    shoot_finished_at: '2026-12-18T18:25:00Z',
    files_delivered_at: '2026-12-18T18:28:00Z',
    channel: 'The Wave 24',
  };
  const shotBeforeMidnightDhaka = {
    id: 11,
    content_type: 'SOT',
    status: 'Assign Editor',
    shoot_started_at: '2026-12-18T17:30:00Z', // 23:30 Dhaka on 2026-12-18 (YESTERDAY)
    shoot_finished_at: '2026-12-18T17:50:00Z',
    files_delivered_at: '2026-12-18T17:55:00Z',
    channel: 'The Wave 24',
  };

  assert.equal(isProductionRowIncluded(shotAfterMidnightDhaka, now), true);
  assert.equal(isProductionRowIncluded(shotBeforeMidnightDhaka, now), false);

  const grouped = groupProductionRows([shotAfterMidnightDhaka, shotBeforeMidnightDhaka], { now });
  assert.deepEqual(
    grouped.sections.shotToday.map((r) => r.id),
    [10]
  );

  // Also test 23:30 UTC on 2026-12-19 (= 05:30 Dhaka on 2026-12-20)
  const nextMorningNow = new Date('2026-12-19T23:45:00Z'); // 05:45 Dhaka on 2026-12-20
  const shot2330Utc = {
    id: 12,
    content_type: 'SHOW',
    status: 'Editing',
    shoot_started_at: '2026-12-19T23:30:00Z', // 05:30 Dhaka on 2026-12-20 (TODAY)
    shoot_finished_at: '2026-12-19T23:40:00Z',
    files_delivered_at: '2026-12-19T23:42:00Z',
    channel: 'The Wave 24',
  };
  const grouped2 = groupProductionRows([shot2330Utc], { now: nextMorningNow });
  assert.deepEqual(
    grouped2.sections.shotToday.map((r) => r.id),
    [12]
  );
});

test('grouping into all 6 sections and counts', () => {
  const now = new Date('2026-12-19T10:00:00Z'); // 16:00 Dhaka on 2026-12-19
  const rows = [
    { id: 1, content_type: 'EXPLAINER', status: 'Ready for Shoot', channel: 'The Wave 24', scheduled_publish_time: '2026-12-19T12:00:00Z' },
    { id: 2, content_type: 'SHOW', status: 'Shooting', channel: 'The Wave 24', shoot_started_at: '2026-12-19T09:00:00Z', camera_operator: 'Karim' },
    { id: 3, content_type: 'SOT', status: 'Assign Editor', channel: 'The Wave Sports', shoot_started_at: '2026-12-19T06:00:00Z', shoot_finished_at: '2026-12-19T07:15:00Z', files_delivered_at: null },
    { id: 4, content_type: 'RECORDED LIVE', status: 'Editing', channel: 'The Wave Sports', shoot_started_at: '2026-12-15T06:00:00Z', files_delivered_at: null },
    { id: 5, content_type: 'EXPLAINER', status: 'Editing', channel: 'The Wave 24', shoot_started_at: '2026-12-10T06:00:00Z', files_delivered_at: '2026-12-10T09:00:00Z', files_problem_at: '2026-12-19T08:00:00Z', files_problem_by: 'Editor', files_problem_note: 'Audio missing' },
    { id: 6, content_type: 'EXPLAINER', status: 'Re-Shoot', channel: 'The Wave 24', reshoot_reason: 'Out of focus' },
    // Excluded rows:
    { id: 7, content_type: 'UNCUT', status: 'Ready for Shoot', channel: 'The Wave 24' },
    { id: 8, content_type: 'PHOTO CARD', status: 'Ready for Shoot', channel: 'The Wave 24' },
    { id: 9, content_type: 'EXPLAINER', status: 'Published', channel: 'The Wave 24', shoot_started_at: '2026-12-19T06:00:00Z' },
    { id: 10, content_type: 'EXPLAINER', status: 'Editing', channel: 'The Wave 24', shoot_started_at: '2026-11-01T06:00:00Z', files_delivered_at: null }, // older than 14 days
  ];

  const res = groupProductionRows(rows, { now });
  assert.deepEqual(res.sections.waiting.map((r) => r.id), [1]);
  assert.deepEqual(res.sections.shooting.map((r) => r.id), [2]);
  assert.deepEqual(res.sections.shotToday.map((r) => r.id), [3]);
  assert.deepEqual(res.sections.filesPending.map((r) => r.id), [4, 3]);
  assert.deepEqual(res.sections.problems.map((r) => r.id), [5]);
  assert.deepEqual(res.sections.reshoot.map((r) => r.id), [6]);
  assert.deepEqual(res.counts, { waiting: 1, shotToday: 1, filesPending: 2, problems: 1 });
});

test('isMyProductionContent matches any of the 11 crew fields or files_delivered_by', () => {
  const actor = { full_name: 'Karim Uddin' };
  assert.equal(isMyProductionContent(actor, { camera_operator: 'Karim Uddin' }), true);
  assert.equal(isMyProductionContent(actor, { presenter_name: ' Karim Uddin ' }), true);
  assert.equal(isMyProductionContent(actor, { data_wrangler: 'Karim Uddin' }), true);
  assert.equal(isMyProductionContent(actor, { files_delivered_by: 'Karim Uddin' }), true);
  assert.equal(isMyProductionContent(actor, { writer: 'Karim Uddin', video_editor: 'Karim Uddin' }), false);
  assert.equal(isMyProductionContent(null, { camera_operator: 'Karim Uddin' }), false);
});

test('isMyProductionContent: camera operator sees Ready for Shoot with empty camera_operator, not another person', () => {
  const camOp = { full_name: 'Karim Uddin', role_camera_operator: true };
  const nonCamOp = { full_name: 'Nusrat Jahan', role_presenter: true };

  const unassignedReady = { status: 'Ready for Shoot', camera_operator: '' };
  const whitespaceReady = { status: 'Ready for Shoot', camera_operator: '   ' };
  const otherAssignedReady = { status: 'Ready for Shoot', camera_operator: 'Rahim Mia' };
  const unassignedShooting = { status: 'Shooting', camera_operator: '' };

  assert.equal(isMyProductionContent(camOp, unassignedReady), true);
  assert.equal(isMyProductionContent(camOp, whitespaceReady), true);
  assert.equal(isMyProductionContent(camOp, otherAssignedReady), false);
  assert.equal(isMyProductionContent(camOp, unassignedShooting), false);
  assert.equal(isMyProductionContent(nonCamOp, unassignedReady), false);
});

test('isMyProductionContent: data wrangler sees post-shoot row with empty files_delivered_at, not already delivered or with open problem', () => {
  const wrangler = { full_name: 'Rafi Hasan', role_data_wrangler: true };
  const nonWrangler = { full_name: 'Karim Uddin', role_camera_operator: true };

  const pendingRow = { status: 'Assign Editor', files_delivered_at: null, files_problem_at: null };
  const deliveredRow = { status: 'Editing', files_delivered_at: '2026-12-19T08:00:00Z', files_problem_at: null };
  const problemRow = { status: 'Editing', files_delivered_at: null, files_problem_at: '2026-12-19T09:00:00Z' };
  const readyRow = { status: 'Ready for Shoot', files_delivered_at: null, files_problem_at: null };

  assert.equal(isMyProductionContent(wrangler, pendingRow), true);
  assert.equal(isMyProductionContent(wrangler, deliveredRow), false);
  assert.equal(isMyProductionContent(wrangler, problemRow), false);
  assert.equal(isMyProductionContent(wrangler, readyRow), false);
  assert.equal(isMyProductionContent(nonWrangler, pendingRow), false);
});

test('groupProductionRows with onlyMine:true includes unassigned waiting for camera op and filesPending for data wrangler', () => {
  const now = new Date('2026-12-19T10:00:00Z');
  const rows = [
    { id: 101, content_type: 'EXPLAINER', status: 'Ready for Shoot', camera_operator: '', channel: 'The Wave 24' },
    { id: 102, content_type: 'EXPLAINER', status: 'Ready for Shoot', camera_operator: 'Other Cam', channel: 'The Wave 24' },
    { id: 103, content_type: 'SOT', status: 'Assign Editor', shoot_started_at: '2026-12-18T08:00:00Z', files_delivered_at: null, files_problem_at: null, channel: 'The Wave 24' },
    { id: 104, content_type: 'SOT', status: 'Editing', shoot_started_at: '2026-12-19T06:00:00Z', files_delivered_at: '2026-12-19T07:00:00Z', files_problem_at: null, channel: 'The Wave 24' },
  ];

  const camOp = { full_name: 'Karim Uddin', role_camera_operator: true };
  const camGrouped = groupProductionRows(rows, { actor: camOp, onlyMine: true, now });
  assert.deepEqual(camGrouped.sections.waiting.map((r) => r.id), [101]);
  assert.deepEqual(camGrouped.sections.filesPending.map((r) => r.id), []);

  const wrangler = { full_name: 'Rafi Hasan', role_data_wrangler: true };
  const wranglerGrouped = groupProductionRows(rows, { actor: wrangler, onlyMine: true, now });
  assert.deepEqual(wranglerGrouped.sections.waiting.map((r) => r.id), []);
  assert.deepEqual(wranglerGrouped.sections.filesPending.map((r) => r.id), [103]);
  assert.deepEqual(wranglerGrouped.sections.shotToday.map((r) => r.id), []);
});

test('upsertProductionRow adds eligible, updates newer, removes Published', () => {
  const now = new Date('2026-12-19T10:00:00Z');
  let list = [];
  list = upsertProductionRow(list, { id: 1, content_type: 'EXPLAINER', status: 'Ready for Shoot', updated_at: '2026-12-19T08:00:00Z' }, now);
  assert.equal(list.length, 1);
  list = upsertProductionRow(list, { id: 1, content_type: 'EXPLAINER', status: 'Shooting', updated_at: '2026-12-19T09:00:00Z' }, now);
  assert.equal(list[0].status, 'Shooting');
  list = upsertProductionRow(list, { id: 1, content_type: 'EXPLAINER', status: 'Published', updated_at: '2026-12-19T10:00:00Z' }, now);
  assert.equal(list.length, 0);
});

test('formatShootDuration', () => {
  assert.equal(formatShootDuration('2026-12-19T06:00:00Z', '2026-12-19T07:15:00Z'), '1 h 15 min');
  assert.equal(formatShootDuration('2026-12-19T06:00:00Z', '2026-12-19T06:40:00Z'), '40 min');
  assert.equal(formatShootDuration(null, '2026-12-19T06:40:00Z'), null);
});

console.log(`All ${passed} tests passed.`);
