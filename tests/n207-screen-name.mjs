import assert from 'node:assert/strict';
import { presenterNamesOf, findPresenter, screenNameLines, cleanScreenNames } from '../lib/screenName.js';
let n = 0;
const test = (name, f) => { f(); n += 1; };

test('presenter names of a content', () => {
  assert.deepEqual(presenterNamesOf({ presenter_name: 'Rina Akter' }), ['Rina Akter']);
  assert.deepEqual(presenterNamesOf({ presenter_name: 'Rina Akter, Karim Uddin; rina akter' }), ['Rina Akter', 'Karim Uddin']);
  assert.deepEqual(presenterNamesOf({ presenter_name: '' }), []);
  assert.deepEqual(presenterNamesOf(null), []);
});
test('find the team member by full name, ignoring case', () => {
  const team = [{ id: 1, full_name: 'Rina Akter' }];
  assert.equal(findPresenter(team, ' rina akter ').id, 1);
  assert.equal(findPresenter(team, 'Nobody'), null);
  assert.equal(findPresenter(team, ''), null);
});
test('popup lines in order, missing values are empty', () => {
  const lines = screenNameLines({ screen_name_bn: 'রিনা', full_name: 'Rina Akter', nickname: 'Rina' });
  assert.deepEqual(lines.map((l) => [l.key, l.value]), [['bn', 'রিনা'], ['en', ''], ['full', 'Rina Akter'], ['nick', 'Rina']]);
  assert.equal(screenNameLines(null, 'Guest Person')[2].value, 'Guest Person');
});
test('clean and check screen names', () => {
  assert.deepEqual(cleanScreenNames('  রিনা ', 'Rina'), { bn: 'রিনা', en: 'Rina', error: '' });
  assert.deepEqual(cleanScreenNames('', null), { bn: null, en: null, error: '' });
  assert.ok(cleanScreenNames('a'.repeat(81), '').error);
  assert.ok(cleanScreenNames('a\nb', '').error);
});
console.log(`n207: ${n} tests passed`);
