import assert from 'node:assert/strict';
import { validateExternalProfile, unreadCount, dhakaRange } from '../lib/externalHome.js';
let n = 0;
const t = (f) => { f(); n += 1; };
t(() => assert.deepEqual(validateExternalProfile({ nickname: 'Rani', phone: '+8801712345678', whatsapp: '' }), {}));
t(() => assert.deepEqual(Object.keys(validateExternalProfile({ nickname: ' ', phone: '0171', whatsapp: 'abc' })).sort(), ['nickname', 'phone', 'whatsapp']));
t(() => assert.equal(validateExternalProfile({ nickname: 'x'.repeat(61), phone: '+8801712345678' }).nickname !== undefined, true));
t(() => assert.equal(unreadCount([{ read: false }, { read: true }, { read: false }]), 2));
t(() => assert.equal(unreadCount(null), 0));
t(() => {
  const a = '2026-12-27T09:41:00+06:00';
  const r = dhakaRange(a, '2026-12-27T11:00:00+06:00');
  assert.ok(r.includes(' - ') && r.endsWith('- 11:00 am'), r);
  assert.equal(dhakaRange(a, ''), dhakaRange(a));
  assert.equal(dhakaRange('', a), '');
  assert.ok(dhakaRange(a, '2026-12-28T11:00:00+06:00').includes('28 Dec'));
});
console.log(`n204: ${n} tests passed`);
