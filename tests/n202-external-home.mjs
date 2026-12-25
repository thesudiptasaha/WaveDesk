import assert from 'node:assert/strict';
import { roleLabel, splitExternalItems, bookingState, needsAnswer, dhakaWhen } from '../lib/externalHome.js';

assert.equal(roleLabel('presenter_name'), 'Presenter');
assert.equal(roleLabel('writer'), 'Research & Script Writer');
assert.equal(roleLabel('video_editor'), 'Video Editor');
assert.equal(roleLabel(''), '');

const a = { id: 1, is_past: false };
const b = { id: 2, is_past: true };
const s = splitExternalItems([a, b]);
assert.deepEqual(s.current, [a]);
assert.deepEqual(s.past, [b]);
assert.deepEqual(splitExternalItems(null), { current: [], past: [] });

assert.equal(bookingState({}), 'none');
assert.equal(bookingState({ booking: { status: 'sent', can_answer: true } }), 'answer');
assert.equal(bookingState({ booking: { status: 'confirmed', can_answer: true } }), 'confirmed');
assert.equal(bookingState({ booking: { status: 'declined', can_answer: true } }), 'declined');
assert.equal(bookingState({ booking: { status: 'sent', can_answer: false } }), 'closed');

assert.equal(needsAnswer([{ booking: { status: 'sent', can_answer: true } }, { booking: null }]).length, 1);

assert.equal(dhakaWhen(null), '');
assert.equal(dhakaWhen('nonsense'), '');
assert.match(dhakaWhen('2026-12-27T03:41:00Z'), /9:41/);
console.log('n202 external home: ok');
