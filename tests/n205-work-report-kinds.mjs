import assert from 'node:assert/strict';
import { buildProductionWorkReport, buildPublishingWorkReport } from '../lib/workReport.js';
let n = 0;
const t = (f) => { f(); n += 1; };
const at = (d, h) => `${d}T${h}:00+06:00`;
t(() => {
  const r = buildProductionWorkReport([
    { kind: 'content', content_id: '2', content_uid: 'U2', slug_name: 'B', content_type: 'SOT', started_at: at('2026-12-13', '11:00'), finished_at: at('2026-12-13', '11:30'), presenter: ' Rina ' },
    { kind: 'content', content_id: '1', content_uid: 'U1', slug_name: 'A', content_type: 'SHOW', started_at: at('2026-12-13', '09:00'), files_delivered_at: at('2026-12-13', '12:00') },
    { kind: 'entry', content_id: 'e', slug_name: 'Aud', content_type: 'AUDITION', started_at: at('2026-12-14', '10:00') },
    { kind: 'content', content_id: '9', started_at: null },
  ]);
  assert.equal(r.days.length, 2);
  assert.deepEqual(r.days[0].items.map((i) => [i.no, i.slug]), [[1, 'A'], [2, 'B']]);
  assert.equal(r.days[0].items[1].minutes, 30);
  assert.equal(r.days[0].items[1].presenter, 'Rina');
  assert.equal(r.days[0].items[0].filesDelivered, true);
  assert.deepEqual(r.totals, { total: 3, entries: 1, minutes: 30, types: { SOT: 1, SHOW: 1, AUDITION: 1 } });
  assert.deepEqual(r.typeKeys, ['AUDITION', 'SHOW', 'SOT']);
});
t(() => {
  const r = buildPublishingWorkReport([
    { content_id: '1', content_uid: 'U1', slug_name: 'A', title: 'T', content_type: 'SHOW', published_at: at('2026-12-13', '18:00'), platforms: ['youtube', 'facebook'], script_words: 130, publisher: 'Pub' },
    { content_id: '2', content_uid: 'U2', slug_name: 'B', content_type: 'PHOTO CARD', published_at: at('2026-12-13', '10:00'), platforms: ['youtube'], script_words: 0 },
    { content_id: '3', published_at: null },
  ]);
  assert.equal(r.days.length, 1);
  assert.deepEqual(r.days[0].items.map((i) => [i.no, i.uid]), [[1, 'U2'], [2, 'U1']]);
  assert.equal(r.totals.seconds, 60);
  assert.deepEqual(r.totals.platforms, { youtube: 2, facebook: 1 });
  assert.deepEqual(r.platformKeys, ['youtube', 'facebook']);
  assert.equal(r.days[0].items[0].durationLabel, '');
  assert.equal(buildPublishingWorkReport([{ published_at: at('2026-12-13', '10:00'), platforms: null }]).days[0].items[0].platforms.length, 0);
});
console.log(`n205: ${n} tests passed`);
