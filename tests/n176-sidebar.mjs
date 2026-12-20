import assert from 'node:assert/strict';
import { buildSidebarGroups, resolveSidebarMode, sidebarReservedWidth } from '../lib/sidebar.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
}

test('mode: saved choice wins, otherwise by screen width', () => {
  assert.equal(resolveSidebarMode(null, 1920), 'open');
  assert.equal(resolveSidebarMode(null, 1366), 'rail');
  assert.equal(resolveSidebarMode('open', 1366), 'open');
  assert.equal(resolveSidebarMode('rail', 1920), 'rail');
  assert.equal(resolveSidebarMode('junk', 1366), 'rail');
});

test('reserved width', () => {
  assert.equal(sidebarReservedWidth('open'), 272);
  assert.equal(sidebarReservedWidth('rail'), 88);
});

test('groups: Home first, Home labels removed from other groups, People last, empty groups dropped', () => {
  const home = [{ label: 'Rundown' }, { label: 'Production' }];
  const sections = [
    { title: 'Manage', items: [{ label: 'Production' }, { label: 'Add channel' }] },
    { title: 'Only home', items: [{ label: 'Rundown' }] },
  ];
  const g = buildSidebarGroups({ homeItems: home, menuSections: sections, peopleItems: [{ label: 'Directory' }] });
  assert.deepEqual(g.map((x) => x.title), ['Home', 'Manage', 'People']);
  assert.deepEqual(g[1].items.map((i) => i.label), ['Add channel']);
});

console.log(`All ${passed} tests passed.`);
