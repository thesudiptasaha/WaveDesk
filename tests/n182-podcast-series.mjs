import assert from 'node:assert/strict';
import { canManagePodcasts, cleanPodcastName, podcastNameTaken, sortPodcasts, parseSeasonEpisode, episodeTag } from '../lib/podcasts.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
}

test('who can manage the list', () => {
  assert.equal(canManagePodcasts({ role: 'manager', active: true }), true);
  assert.equal(canManagePodcasts({ role: 'owner', active: true }), true);
  assert.equal(canManagePodcasts({ role: 'general', active: true, role_producer: true }), true);
  assert.equal(canManagePodcasts({ role: 'general', active: true }), false);
  assert.equal(canManagePodcasts({ role: 'general', active: false, role_producer: true }), false);
  assert.equal(canManagePodcasts(null), false);
});
test('name follows the slug rule', () => {
  assert.equal(cleanPodcastName('talk show!'), 'TALK SHOW');
  assert.equal(cleanPodcastName('  late night  '), 'LATE NIGHT');
  assert.equal(cleanPodcastName('বাংলা'), '');
  assert.equal(cleanPodcastName('A'.repeat(40)).length, 24);
});
test('duplicate names', () => {
  const list = [{ id: 'a', name: 'TALK SHOW' }];
  assert.equal(podcastNameTaken(list, 'talk show'), true);
  assert.equal(podcastNameTaken(list, 'talk show', 'a'), false);
  assert.equal(podcastNameTaken(list, 'other'), false);
});
test('sorting puts stopped podcasts last', () => {
  const out = sortPodcasts([{ name: 'B' }, { name: 'A', active: false }, { name: 'A2' }]).map((p) => p.name);
  assert.deepEqual(out, ['A2', 'B', 'A']);
});
test('season and episode numbers', () => {
  assert.equal(parseSeasonEpisode('3'), 3);
  assert.equal(parseSeasonEpisode(' 12 '), 12);
  assert.equal(parseSeasonEpisode('0'), null);
  assert.equal(parseSeasonEpisode('2.5'), null);
  assert.equal(parseSeasonEpisode(''), null);
  assert.equal(parseSeasonEpisode(null), null);
});
test('episode tag', () => {
  assert.equal(episodeTag({ season: 2, episode: 5 }), 'S2 · E5');
  assert.equal(episodeTag({ season: 1 }), '');
  assert.equal(episodeTag({}), '');
  assert.equal(episodeTag(null), '');
});
console.log(`n182-podcast-series: ${passed} tests passed`);
