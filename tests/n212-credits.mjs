import assert from 'node:assert/strict';
import { creditNames, creditLines } from '../lib/credits.js';
let n = 0;
const t = (f) => { f(); n += 1; };
t(() => {
  assert.deepEqual(creditNames('Rina Akter'), ['Rina Akter']);
  assert.deepEqual(creditNames('Rina Akter, Karim Uddin'), ['Rina Akter', 'Karim Uddin']);
  assert.deepEqual(creditNames('A; B & C\nD'), ['A', 'B', 'C', 'D']);
  assert.deepEqual(creditNames('Rina, rina'), ['Rina']);
  assert.deepEqual(creditNames(null), []);
  assert.deepEqual(creditNames('  '), []);
});
t(() => {
  const spec = [{ label: 'Writer', field: 'writer' }, { label: 'Presenter', field: 'presenter_name' }, { label: 'Video Editor', field: 'video_editor', required: true }];
  assert.deepEqual(creditLines({ writer: 'Ana' }, spec), [
    { label: 'Writer', names: ['Ana'], required: false },
    { label: 'Video Editor', names: [], required: true },
  ]);
  assert.deepEqual(creditLines({ presenter_name: 'X, Y', video_editor: 'Bob' }, spec).map((l) => [l.label, l.names.length]), [['Presenter', 2], ['Video Editor', 1]]);
  assert.deepEqual(creditLines(null, []), []);
});
console.log(`n212: ${n} tests passed`);
