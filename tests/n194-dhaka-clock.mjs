import assert from 'node:assert/strict';
import { dhakaClockParts } from '../lib/dhakaClock.js';
let passed = 0;
const test = (n, f) => { f(); passed += 1; };
test('afternoon in Dhaka', () => {
  const p = dhakaClockParts(Date.UTC(2026, 11, 22, 9, 44, 12));
  assert.equal(p.date, 'Tuesday, 22 December 2026');
  assert.equal(p.time, '3:44:12 PM');
  assert.equal(p.zone, 'BST');
});
test('late evening UTC is the next day in Dhaka', () => {
  const p = dhakaClockParts(Date.UTC(2026, 11, 31, 18, 5, 0));
  assert.equal(p.date, 'Friday, 1 January 2027');
  assert.equal(p.time, '12:05:00 AM');
});
console.log(`n194: ${passed} tests passed`);
