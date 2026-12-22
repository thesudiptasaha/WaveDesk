import assert from 'node:assert/strict';
import { splitTasks, givenState, giveTargets, sortGiven } from '../lib/givenTasks.js';

const own = { id: 1, member_id: 'me', given_by: null };
const fromBoss = { id: 2, member_id: 'me', given_by: 'boss' };
const returnedToMe = { id: 3, member_id: 'me', given_by: 'boss', returned_at: 'x' };
const gaveAli = { id: 4, member_id: 'ali', given_by: 'me', status: 'open' };
const s = splitTasks([own, fromBoss, returnedToMe, gaveAli], 'me');
assert.deepEqual(s.mine.map((t) => t.id), [1, 2]);
assert.deepEqual(s.given.map((t) => t.id), [4]);

assert.equal(givenState({ status: 'open' }), 'open');
assert.equal(givenState({ status: 'done' }), 'done');
assert.equal(givenState({ status: 'open', returned_at: 't' }), 'returned');

const team = [
  { id: 'me', full_name: 'Me', active: true },
  { id: 'b', full_name: 'Bob', active: true, member_type: 'external' },
  { id: 'c', full_name: 'Cy', active: false },
  { id: 'z', full_name: 'Zed', active: true },
  { id: 'a', full_name: 'Ali', active: true },
];
assert.deepEqual(giveTargets(team, 'me').map((m) => m.id), ['a', 'z']);

const sorted = sortGiven([
  { id: 1, status: 'done', updated_at: '2026-12-20' },
  { id: 2, status: 'open', updated_at: '2026-12-21' },
  { id: 3, status: 'open', returned_at: 't', updated_at: '2026-12-19' },
  { id: 4, status: 'done', updated_at: '2026-12-22' },
]);
assert.deepEqual(sorted.map((t) => t.id), [3, 2, 4, 1]);
console.log('n199 given tasks: 4 groups pass');
