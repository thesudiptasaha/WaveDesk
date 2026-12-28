import assert from 'node:assert/strict';
import { assetCategoryLabel, isLinkLocation, filterAssets, assetError } from '../lib/assets.js';
let n = 0;
const t = (f) => { f(); n += 1; };
const list = [
  { id: 1, title: 'Old footage', category: 'archive_footage', location: '\\\\NAS\\archive', note: '2019 floods' },
  { id: 2, title: 'Lower thirds', category: 'graphics', location: 'D:\\Graphics\\LowerThirds', note: '' },
  { id: 3, title: 'Bangla fonts', category: 'fonts', location: 'https://drive.example.com/fonts', note: null },
  { id: 4, title: 'Logos', category: 'graphics', location: 'D:\\Graphics\\Logos' },
];
t(() => {
  assert.equal(assetCategoryLabel('graphics'), 'Graphics assets');
  assert.equal(assetCategoryLabel('nope'), 'Other');
  assert.equal(assetCategoryLabel(''), 'Other');
});
t(() => {
  assert.equal(isLinkLocation('https://drive.google.com/x'), true);
  assert.equal(isLinkLocation('D:\\Graphics'), false);
  assert.equal(isLinkLocation('\\\\NAS\\archive'), false);
  assert.equal(isLinkLocation(null), false);
});
t(() => {
  assert.deepEqual(filterAssets(list).map((a) => a.id), [4, 2, 1, 3]);
  assert.deepEqual(filterAssets(list, { category: 'graphics' }).map((a) => a.id), [4, 2]);
  assert.deepEqual(filterAssets(list, { search: 'nas' }).map((a) => a.id), [1]);
  assert.deepEqual(filterAssets(list, { search: 'FLOODS' }).map((a) => a.id), [1]);
  assert.deepEqual(filterAssets(list, { search: 'fonts' }).map((a) => a.id), [3]);
  assert.deepEqual(filterAssets(null), []);
});
t(() => {
  assert.equal(assetError({ title: '', location: 'x' }), 'Write a title');
  assert.equal(assetError({ title: 'Logos', location: ' ' }), 'Write the folder path or the link');
  assert.equal(assetError({ title: 'Logos', location: 'D:\\x' }), '');
  assert.equal(assetError({ title: 'a'.repeat(151), location: 'x' }), 'The title can be 150 characters at most');
});
console.log(`n214: ${n} tests passed`);
