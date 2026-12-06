/** Alphabet without 0/O/1/I to reduce hand-typing mistakes. */
export const REDEEM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Public salt mixed into the hash (not a server secret). */
export const REDEEM_HASH_PREFIX = 'GXW1|';

const STORAGE_KEY = 'gxw-redeem-unlocked-v1';

/**
 * Normalize user input to `GXW-XXXX-XXXX`, or null if invalid shape.
 * Case-insensitive; spaces and full-width dashes ignored.
 */
export function normalizeRedeemCode(raw) {
  if (raw == null) return null;
  let s = String(raw)
    .trim()
    .toUpperCase()
    .replace(/[\s\u3000]+/g, '')
    .replace(/[－—–‐‑]/g, '-');

  if (s.startsWith('GXW-')) {
    // keep
  } else if (s.startsWith('GXW')) {
    s = `GXW-${s.slice(3)}`;
  } else {
    return null;
  }

  const compact = s.replace(/-/g, '');
  if (!compact.startsWith('GXW')) return null;
  const body = compact.slice(3);
  if (body.length !== 8) return null;
  for (const ch of body) {
    if (!REDEEM_ALPHABET.includes(ch)) return null;
  }
  return `GXW-${body.slice(0, 4)}-${body.slice(4)}`;
}

export async function sha256Hex(text) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('SHA-256 unavailable: Web Crypto SubtleCrypto is required');
  }
  const data = new TextEncoder().encode(text);
  const buf = await subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashRedeemCode(normalized) {
  const code = normalizeRedeemCode(normalized);
  if (!code) return null;
  return sha256Hex(`${REDEEM_HASH_PREFIX}${code}`);
}

export async function verifyRedeemCode(raw, hashList) {
  const code = normalizeRedeemCode(raw);
  if (!code) return { ok: false, reason: 'format' };
  const digest = await hashRedeemCode(code);
  const set = hashList instanceof Set ? hashList : new Set(hashList || []);
  if (!set.has(digest)) return { ok: false, reason: 'invalid' };
  return { ok: true, code, digest };
}

export function isUnlockRemembered(storage = globalThis.localStorage) {
  try {
    return storage?.getItem?.(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function rememberUnlock(storage = globalThis.localStorage) {
  try {
    storage?.setItem?.(STORAGE_KEY, '1');
  } catch {
    // ignore quota / private mode
  }
}

export function clearUnlock(storage = globalThis.localStorage) {
  try {
    storage?.removeItem?.(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export { STORAGE_KEY as REDEEM_STORAGE_KEY };
