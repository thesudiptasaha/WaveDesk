import test from 'node:test';
import assert from 'node:assert/strict';
import { typeHasSpeakers, newSpeaker, normalizeSpeakers, speakersError, speakerLine, MAX_SPEAKERS } from '../lib/speakers.js';

test('types', () => {
  assert.equal(typeHasSpeakers('UNCUT'), true);
  assert.equal(typeHasSpeakers('SOT'), true);
  assert.equal(typeHasSpeakers('EXPLAINER'), false);
});
test('newSpeaker and normalize', () => {
  assert.deepEqual(newSpeaker('s1'), { id: 's1', name: '', identity: '', designation: '', political_designation: '' });
  assert.deepEqual(normalizeSpeakers(null), []);
  assert.deepEqual(normalizeSpeakers([{ id: 'a', name: ' Rahim ' }, null]), [{ id: 'a', name: 'Rahim', identity: '', designation: '', political_designation: '' }]);
});
test('speakersError', () => {
  assert.equal(speakersError([{ name: ' ' }]), 'Every speaker needs a name');
  assert.equal(speakersError([{ name: 'A' }]), '');
  assert.equal(speakersError([]), '');
  assert.match(speakersError(Array.from({ length: MAX_SPEAKERS + 1 }, () => ({ name: 'A' }))), /up to 20/);
});
test('speakerLine', () => {
  assert.equal(speakerLine({ name: 'Rahim', identity: 'Resident', designation: '', political_designation: 'MP' }), 'Rahim, Resident, MP');
  assert.equal(speakerLine({ name: 'Karim' }), 'Karim');
});
