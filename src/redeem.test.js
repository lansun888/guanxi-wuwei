import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  normalizeRedeemCode,
  hashRedeemCode,
  verifyRedeemCode,
  isUnlockRemembered,
  rememberUnlock,
  clearUnlock,
  REDEEM_STORAGE_KEY,
} from './redeem.js';
import { REDEEM_HASH_LIST, REDEEM_HASH_SET } from './data/redeemHashes.js';

const secretsPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../guanxi-wuwei-secrets/redeem-codes-20261207.txt',
);

function loadPlainCodes() {
  const raw = readFileSync(secretsPath, 'utf8');
  return raw
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
}

describe('redeem codes', () => {
  it('normalizes case, spaces, and optional dashes', () => {
    expect(normalizeRedeemCode('  gxw-ab2c-def3  ')).toBe('GXW-AB2C-DEF3');
    expect(normalizeRedeemCode('gxwab2cdef3')).toBe('GXW-AB2C-DEF3');
    expect(normalizeRedeemCode('GXW AB2C DEF3')).toBe('GXW-AB2C-DEF3');
    expect(normalizeRedeemCode('GXW－AB2C－DEF3')).toBe('GXW-AB2C-DEF3');
  });

  it('rejects invalid shapes and digits/letters outside the safe alphabet', () => {
    expect(normalizeRedeemCode('')).toBeNull();
    expect(normalizeRedeemCode('HELLO')).toBeNull();
    expect(normalizeRedeemCode('GXW-0000-1111')).toBeNull();
    expect(normalizeRedeemCode('GXW-AB2C-DEF')).toBeNull();
  });

  it('verifies against an in-memory hash set (CI-safe)', async () => {
    const code = 'GXW-AB2C-DEF3';
    const digest = await hashRedeemCode(code);
    const ok = await verifyRedeemCode('  gxw-ab2c-def3 ', [digest]);
    expect(ok).toEqual({ ok: true, code, digest });
    const bad = await verifyRedeemCode('GXW-AAAA-AAAA', [digest]);
    expect(bad.ok).toBe(false);
    expect(bad.reason).toBe('invalid');
  });

  it('rejects unknown codes against the shipped hash list', async () => {
    const result = await verifyRedeemCode('GXW-AAAA-AAAA', REDEEM_HASH_LIST);
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('invalid');
  });

  it('hash list has 200 unique digests and no plaintext GXW codes', () => {
    expect(REDEEM_HASH_LIST).toHaveLength(200);
    expect(new Set(REDEEM_HASH_LIST).size).toBe(200);
    expect(REDEEM_HASH_LIST.every((h) => /^[a-f0-9]{64}$/.test(h))).toBe(true);
    const file = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'data/redeemHashes.js'),
      'utf8',
    );
    expect(file).not.toMatch(/GXW-[A-Z2-9]{4}-[A-Z2-9]{4}/);
  });

  it.skipIf(!existsSync(secretsPath))(
    'accepts a real generated plaintext code despite case/space noise',
    async () => {
      const codes = loadPlainCodes();
      expect(codes.length).toBe(200);
      const sample = codes[0];
      const noisy = `  ${sample.toLowerCase().replace('-', ' - ')}  `;
      const result = await verifyRedeemCode(noisy, REDEEM_HASH_SET);
      expect(result.ok).toBe(true);
      expect(result.code).toBe(sample);
    },
  );

  it('remembers unlock in a storage stub', () => {
    const mem = new Map();
    const storage = {
      getItem: (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => mem.set(k, String(v)),
      removeItem: (k) => mem.delete(k),
    };
    clearUnlock(storage);
    expect(isUnlockRemembered(storage)).toBe(false);
    rememberUnlock(storage);
    expect(isUnlockRemembered(storage)).toBe(true);
    expect(mem.get(REDEEM_STORAGE_KEY)).toBe('1');
  });

  it('hashRedeemCode is stable for a fixed code', async () => {
    const a = await hashRedeemCode('GXW-AB2C-DEF3');
    const b = await hashRedeemCode('gxw-ab2c-def3');
    expect(a).toBe(b);
    expect(a).toMatch(/^[a-f0-9]{64}$/);
  });
});
