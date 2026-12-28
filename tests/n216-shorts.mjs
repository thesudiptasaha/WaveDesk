import test from 'node:test';
import assert from 'node:assert/strict';
import { makeShort, shortError, shortPlatformIds, shortLinks, shortHasLink, setShortLink, shortRundownText } from '../lib/shorts.js';

test('makeShort and shortError', () => {
  const s = makeShort({ title: ' Goal ', description: 'Best goal', onVideoText: 'GOAL!' }, 3, 'x1');
  assert.equal(s.title, 'Goal'); assert.equal(s.caption, 'Best goal'); assert.equal(s.n, 3); assert.deepEqual(s.links, {});
  assert.equal(shortError({ title: ' ' }), 'Write a title for the short');
  assert.equal(shortError({ title: 'A' }), '');
});
test('platforms and links', () => {
  assert.deepEqual(shortPlatformIds({ platforms: ['youtube'] }), ['youtube']);
  assert.deepEqual(shortPlatformIds({ platform: 'facebook' }), ['facebook']);
  assert.deepEqual(shortPlatformIds({}), []);
  assert.deepEqual(shortLinks({ links: { youtube: 'https://y', facebook: '' } }), [{ platform: 'youtube', url: 'https://y' }]);
  assert.deepEqual(shortLinks({ url: 'https://old', platform: 'facebook' }), [{ platform: 'facebook', url: 'https://old' }]);
  assert.equal(shortHasLink({}), false);
});
test('setShortLink adds and removes', () => {
  const a = setShortLink({ links: {} }, 'youtube', ' https://y ');
  assert.deepEqual(a.links, { youtube: 'https://y' });
  assert.deepEqual(setShortLink(a, 'youtube', '').links, {});
});
test('rundown text uses the title only after a link', () => {
  assert.equal(shortRundownText({ title: 'Goal of the day', links: { youtube: 'https://y' } }, 2, 3), 'Goal of the day');
  assert.equal(shortRundownText({ title: 'Goal' }, 2, 3), 'Short clip 2 of 3, cut from the main video');
  assert.equal(shortRundownText({ links: { youtube: 'https://y' } }, 1, 1), 'Short clip 1 of 1, cut from the main video');
});
