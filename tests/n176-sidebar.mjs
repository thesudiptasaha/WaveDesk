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

test('entries: home first, then Photo Card Desk, Directory, one Setup button, Reports', () => {
  const home = [{ label: 'Rundown' }, { label: 'Production' }];
  const sections = [
    { title: 'Manage', items: [{ label: 'Production' }, { label: 'Setup' }, { label: 'Photo Card Desk' }] },
    { title: 'Reports & data', items: [{ label: 'Reports' }] },
  ];
  const e = buildSidebarEntries({ homeItems: home, menuSections: sections, extraItems: [{ label: 'Directory' }] });
  assert.deepEqual(e.map((x) => x.label), ['Rundown', 'Production', 'Photo Card Desk', 'Directory', 'Setup', 'Reports']);
  assert.ok(e.every((x) => x.type === 'item'));
});

test('several items of one group share one expandable button', () => {
  const e = buildSidebarEntries({ homeItems: [], menuSections: [{ title: 'Manage', items: [{ label: 'Photo Card Desk' }, { label: 'Mystery' }, { label: 'Setup' }] }], extraItems: [] });
  const setup = e.find((x) => x.type === 'group');
  assert.deepEqual(setup.items.map((i) => i.label), ['Mystery', 'Setup']);
});

console.log(`All ${passed} tests passed.`);
