import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBoard } from '../lib/productionBoard.js';
import { buildProductionWorkReport } from '../lib/workReport.js';

const range = { start: '2026-12-29', end: '2026-12-29' };
const base = { range, today: '2026-12-29', actor: null, team: [] };
const rows = [
  { id: 1, content_type: 'EXPLAINER', status: 'Editing', slug_name: 'ex', shoot_started_at: '2026-12-29T04:00:00Z', shoot_finished_at: '2026-12-29T05:00:00Z', files_delivered_at: '2026-12-29T06:00:00Z', writer: 'Wri', presenter_name: 'Anika' },
  { id: 2, content_type: 'PACKAGE', status: 'Editing', slug_name: 'pk', shoot_started_at: '2026-12-29T06:00:00Z', shoot_finished_at: '2026-12-29T06:30:00Z', files_delivered_at: '2026-12-29T07:00:00Z', voice_over_artist: 'Rina' },
  { id: 3, content_type: 'LIVE', status: 'Published', slug_name: 'lv', live_started_at: '2026-12-29T08:00:00Z', live_finished_at: '2026-12-29T09:00:00Z' },
  { id: 4, content_type: 'SOT', status: 'Editing', slug_name: 'sot', shoot_started_at: '2026-12-29T04:30:00Z', files_delivered_at: '2026-12-29T06:00:00Z' },
  { id: 5, content_type: 'RECORDED LIVE', status: 'Editing', slug_name: 'rl', shoot_started_at: '2026-12-29T10:00:00Z', files_delivered_at: '2026-12-29T11:00:00Z' },
  { id: 6, content_type: 'LIVE', status: 'Ready for Live', slug_name: 'lv-not-yet' },
  { id: 7, content_type: 'SHOW', status: 'Editing', slug_name: 'show-files-pending', shoot_started_at: '2026-12-29T04:30:00Z' },
];
test('log counts Explainer, Package, Live, Recorded Live, Show and Podcast (not SOT)', () => {
  const b = buildBoard(rows, [], base);
  assert.deepEqual(b.log.map((i) => i.row.id), [1, 7, 2, 3, 5]);
  assert.deepEqual(b.typeCounts.map((t) => t.label).sort(), ['EXPLAINER', 'LIVE', 'PACKAGE', 'RECORDED LIVE', 'SHOW']);
  const podcast = { id: 9, content_type: 'PODCAST', status: 'Editing', slug_name: 'pod', shoot_started_at: '2026-12-29T03:00:00Z', files_delivered_at: '2026-12-29T06:00:00Z' };
  assert.ok(buildBoard([podcast], [], base).log.some((i) => i.row.id === 9));
});
test('a Live is on the log with its live start and end; Package carries the voice artist', () => {
  const b = buildBoard(rows, [], base);
  const live = b.log.find((i) => i.row.id === 3);
  assert.equal(live.startedAt, '2026-12-29T08:00:00Z');
  assert.equal(live.finishedAt, '2026-12-29T09:00:00Z');
  assert.equal(b.log.find((i) => i.row.id === 2).crew.voice_over_artist, 'Rina');
  assert.equal(b.log.find((i) => i.row.id === 1).crew.writer, 'Wri');
});
test('a Live that has not gone on air is not on the log; a SOT with files pending stays visible in the follow-up', () => {
  const sot = { id: 8, content_type: 'SOT', status: 'Editing', slug_name: 'sot-pending', shoot_started_at: '2026-12-29T04:30:00Z' };
  const b = buildBoard([...rows, sot], [], base);
  assert.ok(!b.log.some((i) => i.row.id === 6));
  assert.ok(!b.log.some((i) => i.row.id === 8));
  assert.deepEqual(b.followup.map((i) => i.row.id), [8]);
});
test('production report item carries the voice artist', () => {
  const r = buildProductionWorkReport([{ kind: 'content', content_id: '2', content_type: 'PACKAGE', started_at: '2026-12-29T06:00:00Z', finished_at: '2026-12-29T06:30:00Z', voice_artist: ' Rina ' }]);
  assert.equal(r.days[0].items[0].voiceArtist, 'Rina');
});
