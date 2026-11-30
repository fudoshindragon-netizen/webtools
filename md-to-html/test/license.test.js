import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLicense, isProductConfigured, GUMROAD_VERIFY_URL } from '../src/lib/license.js';
import { PRO_PRODUCT_ID, PRO_PURCHASE_URL } from '../src/config.js';

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
}
function fakeFetch(status, json, calls = []) {
  const fn = async (url, init) => {
    calls.push({ url, init });
    return { status, json: async () => json };
  };
  fn.calls = calls;
  return fn;
}
const REAL_ID = 'TEST_PRODUCT_ID_abc==';
const mk = (o = {}) => createLicense({ productId: REAL_ID, storageKey: 'k', toolName: 'Tool', storage: memStorage(), ...o });

test('shipped config is a PLACEHOLDER with no purchase URL (nothing on sale)', () => {
  assert.ok(PRO_PRODUCT_ID.startsWith('PLACEHOLDER'));
  assert.equal(isProductConfigured(PRO_PRODUCT_ID), false);
  assert.equal(PRO_PURCHASE_URL, '');
});

test('placeholder product: any key, even one Gumroad would accept, does not unlock and makes no network call', async () => {
  const f = fakeFetch(200, { success: true, purchase: {} });
  const lic = createLicense({ productId: PRO_PRODUCT_ID, storageKey: 'k', toolName: 'Tool', storage: memStorage(), fetchImpl: f });
  const r = await lic.verify('FAKE-TEST-KEY-0000');
  assert.equal(r.status, 'not_for_sale');
  assert.equal(f.calls.length, 0);
  assert.equal(lic.isUnlocked(), false);
});

test('placeholder product: forged localStorage entry does not unlock', () => {
  const s = memStorage();
  s.setItem('k', JSON.stringify({ key: 'x', productId: PRO_PRODUCT_ID }));
  const lic = createLicense({ productId: PRO_PRODUCT_ID, storageKey: 'k', toolName: 'Tool', storage: s });
  assert.equal(lic.isUnlocked(), false);
});

test('configured product: fake key rejected by Gumroad stays locked', async () => {
  const f = fakeFetch(404, { success: false, message: 'That license does not exist for the provided product.' });
  const lic = mk({ fetchImpl: f });
  const r = await lic.verify('FAKE-TEST-KEY-0000');
  assert.equal(r.status, 'invalid');
  assert.equal(lic.isUnlocked(), false);
});

test('configured product: request shape = POST product_id + license_key, increment_uses_count=false', async () => {
  const f = fakeFetch(200, { success: true, purchase: { product_id: REAL_ID } });
  const lic = mk({ fetchImpl: f });
  await lic.verify('  REAL-KEY-1234  ');
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, GUMROAD_VERIFY_URL);
  assert.equal(f.calls[0].init.method, 'POST');
  const body = new URLSearchParams(f.calls[0].init.body.toString());
  assert.equal(body.get('product_id'), REAL_ID);
  assert.equal(body.get('license_key'), 'REAL-KEY-1234');
  assert.equal(body.get('increment_uses_count'), 'false');
  assert.deepEqual([...body.keys()].sort(), ['increment_uses_count', 'license_key', 'product_id']);
});

test('configured product: valid Gumroad purchase unlocks and persists across reloads', async () => {
  const s = memStorage();
  const lic = mk({ storage: s, fetchImpl: fakeFetch(200, { success: true, purchase: { product_id: REAL_ID } }) });
  const r = await lic.verify('REAL-KEY-1234');
  assert.equal(r.status, 'valid');
  assert.equal(lic.isUnlocked(), true);
  const reloaded = mk({ storage: s });
  assert.equal(reloaded.isUnlocked(), true);
  reloaded.clear();
  assert.equal(mk({ storage: s }).isUnlocked(), false);
});

test('unlock saved for another product id does not carry over', async () => {
  const s = memStorage();
  await mk({ storage: s, fetchImpl: fakeFetch(200, { success: true, purchase: {} }) }).verify('K');
  const other = createLicense({ productId: 'OTHER_ID', storageKey: 'k', toolName: 'Tool', storage: s });
  assert.equal(other.isUnlocked(), false);
});

test('key for a different product is rejected', async () => {
  const lic = mk({ fetchImpl: fakeFetch(200, { success: true, purchase: { product_id: 'SOMETHING_ELSE' } }) });
  assert.equal((await lic.verify('K')).status, 'invalid');
  assert.equal(lic.isUnlocked(), false);
});

for (const flag of ['refunded', 'chargebacked', 'disputed']) {
  test(`${flag} purchase stays locked`, async () => {
    const lic = mk({ fetchImpl: fakeFetch(200, { success: true, purchase: { [flag]: true } }) });
    assert.equal((await lic.verify('K')).status, 'revoked');
    assert.equal(lic.isUnlocked(), false);
  });
}

test('network error, 5xx and unreadable JSON fail closed', async () => {
  const boom = async () => { throw new Error('offline'); };
  let lic = mk({ fetchImpl: boom });
  assert.equal((await lic.verify('K')).status, 'error');
  lic = mk({ fetchImpl: fakeFetch(502, { success: true }) });
  assert.equal((await lic.verify('K')).status, 'error');
  lic = mk({ fetchImpl: async () => ({ status: 200, json: async () => { throw new Error('bad'); } }) });
  assert.equal((await lic.verify('K')).status, 'error');
  assert.equal(lic.isUnlocked(), false);
});

test('empty key is rejected without a network call', async () => {
  const f = fakeFetch(200, { success: true });
  const lic = mk({ fetchImpl: f });
  assert.equal((await lic.verify('   ')).status, 'invalid');
  assert.equal(f.calls.length, 0);
});
