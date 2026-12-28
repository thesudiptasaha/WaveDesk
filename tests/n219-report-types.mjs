import test from 'node:test';
import assert from 'node:assert/strict';
import { rowTypeKey, typeLabel, reportTypesIn, filterByTypes, typesText } from '../lib/reportTypes.js';

const rows = [{ content_type: 'SOT' }, { content_type: 'SOT' }, { content_type: 'PACKAGE' }, { content_type: ' ' }];
test('rowTypeKey and typeLabel', () => {
  assert.equal(rowTypeKey({ content_type: 'SOT' }), 'SOT');
  assert.equal(rowTypeKey({ content_type: ' ' }), 'OTHER');
  assert.equal(rowTypeKey({}), 'OTHER');
  assert.equal(typeLabel('RECORDED LIVE'), 'Recorded Live');
  assert.equal(typeLabel('AUDITION'), 'AUDITION');
});
test('reportTypesIn counts and sorts', () => {
  const t = reportTypesIn(rows);
  assert.deepEqual(t.map((x) => [x.key, x.count]), [['SOT', 2], ['OTHER', 1], ['PACKAGE', 1]]);
  assert.deepEqual(reportTypesIn(null), []);
});
test('filterByTypes', () => {
  assert.equal(filterByTypes(rows, []).length, 4);
  assert.equal(filterByTypes(rows, ['PACKAGE']).length, 1);
  assert.equal(filterByTypes(rows, ['SOT', 'PACKAGE']).length, 3);
  assert.equal(filterByTypes(rows, ['LIVE']).length, 0);
});
test('typesText', () => {
  assert.equal(typesText([]), '');
  assert.equal(typesText(['SOT', 'PACKAGE']), 'Package, SOT');
});
