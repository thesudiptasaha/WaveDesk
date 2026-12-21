import assert from 'node:assert/strict';
import { isNewPodcastEpisode, rulesFor, isLateNotice, crewNoticeStatus, crewToTell } from '../lib/crewNotice.js';

let passed = 0;
const test = (n, fn) => { fn(); passed += 1; };
const NOW = new Date('2026-12-25T06:00:00Z').getTime();
const at = (h) => new Date(NOW + h * 3600e3).toISOString();
const team = [{ full_name: 'Lia Light' }, { full_name: 'Sam Set' }];

test('new podcast = episode 1', () => {
  assert.equal(isNewPodcastEpisode({ episode: 1 }), true);
  assert.equal(isNewPodcastEpisode({ episode: 3 }), false);
  assert.equal(isNewPodcastEpisode({}), false);
  assert.equal(rulesFor({ episode: 1 }).length, 4);
  assert.equal(rulesFor({ episode: 2 }).length, 3);
});
test('late notice', () => {
  assert.equal(isLateNotice(at(6), 24, NOW), true);
  assert.equal(isLateNotice(at(120), 24, NOW), false);
  assert.equal(isLateNotice(at(1), 0, NOW), false);
  assert.equal(isLateNotice(null, 24, NOW), false);
});
test('status per person', () => {
  const row = { id: 7, episode: 2, shoot_planned_at: at(10), light_designer: 'Lia Light', set_designer: '', makeup_artist: 'Outside Mia' };
  const notices = [{ content_id: '7', role_key: 'light_designer', person_name: 'Lia Light', shoot_planned_at: at(10), late: true, source: 'auto' }];
  const st = Object.fromEntries(crewNoticeStatus(row, notices, team, NOW).map((s) => [s.key, s]));
  assert.equal(st.light_designer.state, 'told');
  assert.equal(st.light_designer.late, true);
  assert.equal(st.set_designer.state, 'unassigned');
  assert.equal(st.makeup_artist.state, 'phone');
  assert.equal(st.graphic_designer, undefined);
});
test('a changed shoot time needs a new notice', () => {
  const row = { id: 7, episode: 2, shoot_planned_at: at(100), light_designer: 'Lia Light' };
  const notices = [{ content_id: '7', role_key: 'light_designer', person_name: 'Lia Light', shoot_planned_at: at(10) }];
  const s = crewNoticeStatus(row, notices, team, NOW).find((x) => x.key === 'light_designer');
  assert.equal(s.state, 'waiting');
});
test('no date yet', () => {
  const s = crewNoticeStatus({ id: 1, episode: 2, light_designer: 'Lia Light' }, [], team, NOW).find((x) => x.key === 'light_designer');
  assert.equal(s.state, 'no_date');
});
test('crew to tell list', () => {
  const rows = [
    { id: 1, content_type: 'PODCAST', episode: 2, shoot_planned_at: at(50), light_designer: 'Outside Mia' },
    { id: 2, content_type: 'PODCAST', episode: 2, shoot_planned_at: at(5), light_designer: 'Lia Light' },
    { id: 3, content_type: 'EXPLAINER', light_designer: 'Lia Light' },
    { id: 4, content_type: 'PODCAST', episode: 2, shoot_started_at: at(-1), shoot_planned_at: at(-2), light_designer: 'Lia Light' },
  ];
  const out = crewToTell(rows, [], team, NOW);
  assert.deepEqual(out.map((i) => [i.row.id, i.key, i.state]), [[2, 'set_designer', 'unassigned'], [2, 'light_designer', 'waiting'], [2, 'makeup_artist', 'unassigned'], [1, 'set_designer', 'unassigned'], [1, 'light_designer', 'phone'], [1, 'makeup_artist', 'unassigned']]);
});
console.log(`n183-crew-notice: ${passed} tests passed`);
