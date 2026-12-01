// Pro unlock via a Gumroad license key.
//
// How it works:
// - The visitor pastes the license key from their Gumroad receipt.
// - We POST the key and this tool's Gumroad product id to Gumroad's public
//   license-verify endpoint, with increment_uses_count=false so checking a key
//   never changes anything on Gumroad. Nothing else is sent.
// - On a valid, non-refunded purchase we remember the key in localStorage.
// - Fails closed: network errors, server errors, unreadable answers, refunds,
//   chargebacks and disputes all mean "locked".
// - While the product id is still a PLACEHOLDER (no Gumroad product exists yet),
//   nothing can unlock and no network call is made. The UI says Pro is not on
//   sale yet. It never pretends a key worked.
//
// Honest limit: this is a client-side gate in a static app. A determined user
// can bypass it in devtools. That is the same trade-off as Plain Resume Check.

export const GUMROAD_VERIFY_URL = 'https://api.gumroad.com/v2/licenses/verify';

export function isProductConfigured(productId) {
  return typeof productId === 'string' && productId.length > 0 && !productId.startsWith('PLACEHOLDER');
}

function safeStorage(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

/**
 * @param {object} opts
 * @param {string} opts.productId   Gumroad product id (or PLACEHOLDER_...)
 * @param {string} opts.storageKey  localStorage key for this tool
 * @param {string} opts.toolName    Shown in messages
 * @param {Function} [opts.fetchImpl]
 * @param {Storage} [opts.storage]
 */
export function createLicense({ productId, storageKey, toolName, fetchImpl, storage }) {
  const store = () => safeStorage(storage);
  const doFetch = (...args) => (fetchImpl || globalThis.fetch)(...args);
  let sessionUnlock = null; // used if storage is unavailable

  function isUnlocked() {
    if (!isProductConfigured(productId)) return false;
    if (sessionUnlock && sessionUnlock.productId === productId) return true;
    try {
      const raw = store()?.getItem(storageKey);
      if (!raw) return false;
      const v = JSON.parse(raw);
      return !!v && typeof v.key === 'string' && v.key.length > 0 && v.productId === productId;
    } catch {
      return false;
    }
  }

  function save(key) {
    const value = { key, productId, verifiedAt: new Date().toISOString() };
    sessionUnlock = value;
    try {
      store()?.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* storage blocked: unlock lasts for this tab only */
    }
  }

  function clear() {
    sessionUnlock = null;
    try {
      store()?.removeItem(storageKey);
    } catch {
      /* nothing to clear */
    }
  }

  /** @returns {Promise<{status:'valid'|'invalid'|'revoked'|'error'|'not_for_sale', message:string}>} */
  async function verify(rawKey) {
    if (!isProductConfigured(productId)) {
      return {
        status: 'not_for_sale',
        message: `${toolName} Pro is not on sale yet, so no key can unlock it. Nothing was unlocked and nothing was sent anywhere. All free features keep working.`,
      };
    }
    const key = String(rawKey || '').trim();
    if (!key) return { status: 'invalid', message: 'Enter the license key from your Gumroad receipt.' };

    const body = new URLSearchParams({ product_id: productId, license_key: key, increment_uses_count: 'false' });
    let response;
    try {
      response = await doFetch(GUMROAD_VERIFY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
    } catch {
      return { status: 'error', message: 'Could not reach Gumroad to check that key, so Pro stays locked. Check your connection and try again.' };
    }
    let json = null;
    try {
      json = await response.json();
    } catch {
      json = null;
    }
    if (!response || response.status >= 500 || !json) {
      return { status: 'error', message: 'Gumroad did not answer properly, so Pro stays locked. Try again in a few minutes.' };
    }
    if (json.success !== true) {
      return { status: 'invalid', message: `That key was not accepted for ${toolName} Pro. Copy it exactly from your Gumroad receipt.` };
    }
    const p = json.purchase || {};
    if (p.product_id && p.product_id !== productId) {
      return { status: 'invalid', message: `That key belongs to a different product, not ${toolName} Pro.` };
    }
    if (p.refunded || p.chargebacked || p.disputed || p.subscription_cancelled_at || p.subscription_failed_at) {
      return { status: 'revoked', message: 'This purchase was refunded, charged back, disputed or cancelled, so Pro stays locked.' };
    }
    save(key);
    return { status: 'valid', message: `${toolName} Pro unlocked on this browser.` };
  }

  return { isUnlocked, verify, clear, productId, configured: isProductConfigured(productId) };
}
