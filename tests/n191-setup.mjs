import assert from 'node:assert/strict';
import { setupTabsFor, currentSetupTab } from '../lib/setup.js';
let passed = 0;
const test = (n, f) => { f(); passed += 1; };
test('admin tabs', () => {
  assert.equal(setupTabsFor({ isAdmin: true, podcastsEnabled: true }).length, 7);
  assert.deepEqual(setupTabsFor({ isAdmin: true, podcastsEnabled: false }), ['channels', 'templates', 'platforms', 'sponsors', 'team', 'external']);
});
test('member tabs', () => {
  assert.deepEqual(setupTabsFor({ canTemplates: true }), ['templates']);
  assert.deepEqual(setupTabsFor({ canPodcasts: true, canExternals: true, podcastsEnabled: true }), ['shows', 'external']);
  assert.deepEqual(setupTabsFor({ canPodcasts: true, podcastsEnabled: false }), []);
  assert.deepEqual(setupTabsFor({}), []);
});
test('current tab', () => {
  assert.equal(currentSetupTab('team', ['channels', 'team']), 'team');
  assert.equal(currentSetupTab('shows', ['channels']), 'channels');
  assert.equal(currentSetupTab('x', []), '');
});
console.log(`n191: ${passed} tests passed`);
