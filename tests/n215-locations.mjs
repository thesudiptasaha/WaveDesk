import test from 'node:test';
import assert from 'node:assert/strict';
import { locationNames, locationChoice, locationError, OTHER_LOCATION } from '../lib/locations.js';

test('locationNames sorts and drops blanks', () => {
  assert.deepEqual(locationNames([{ name: 'Studio 2' }, { name: 'Outdoor' }, { name: ' ' }]), ['Outdoor', 'Studio 2']);
  assert.deepEqual(locationNames(null), []);
});
test('locationChoice', () => {
  const names = ['Studio 1', 'Studio 2'];
  assert.deepEqual(locationChoice('studio 1', names), { choice: 'Studio 1', other: '' });
  assert.deepEqual(locationChoice('Mirpur Stadium', names), { choice: OTHER_LOCATION, other: 'Mirpur Stadium' });
  assert.deepEqual(locationChoice('  ', names), { choice: '', other: '' });
});
test('locationError', () => {
  assert.equal(locationError('', []), 'Write a location name');
  assert.equal(locationError('studio 1', ['Studio 1']), 'This location is already in the list');
  assert.equal(locationError('Studio 3', ['Studio 1']), '');
  assert.match(locationError('x'.repeat(121), []), /120/);
});
