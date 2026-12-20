import assert from 'node:assert/strict';
import { buildSidebarEntries, resolveSidebarMode, sidebarReservedWidth } from '../lib/sidebar.js';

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

test('entries: home first, related items share one group, single items stay plain, unknown goes to Setup', () => {
  const home = [{ label: 'Rundown' }, { label: 'Production' }];
  const sections = [
    { title: 'Manage', items: [{ label: 'Production' }, { label: 'Team & permissions' }, { label: 'Add channel' }, { label: 'Advertisers' }, { label: 'Photo Card Desk' }, { label: 'Mystery' }] },
    { title: 'Reports & data', items: [{ label: 'Database Backup' }] },
  ];
  const e = buildSidebarEntries({ homeItems: home, menuSections: sections, extraItems: [{ label: 'Directory' }] });
  assert.deepEqual(e.map((x) => x.label), ['Rundown', 'Production', 'Photo Card Desk', 'People', 'Setup', 'Database Backup']);
  assert.equal(e[2].type, 'item');
  assert.equal(e[3].type, 'group');
  assert.deepEqual(e[3].items.map((i) => i.label), ['Team & permissions', 'Directory']);
  assert.deepEqual(e[4].items.map((i) => i.label), ['Add channel', 'Advertisers', 'Mystery']);
});

console.log(`All ${passed} tests passed.`);
