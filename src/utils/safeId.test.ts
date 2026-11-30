import { afterEach, describe, expect, it } from 'vitest';
import { generateSafeId } from './safeId';

describe('generateSafeId cross-browser fallback', () => {
  const originalCryptoDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'crypto');

  afterEach(() => {
    if (originalCryptoDescriptor) {
      Object.defineProperty(globalThis, 'crypto', originalCryptoDescriptor);
    }
  });

  it('generates unique valid IDs with native crypto', () => {
    const a = generateSafeId();
    const b = generateSafeId();
    expect(a.length).toBeGreaterThan(10);
    expect(a).not.toBe(b);
  });

  it('falls back cleanly when crypto.randomUUID is unavailable (older browsers / HTTP)', () => {
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      value: {
        getRandomValues: (arr: Uint8Array) => {
          for (let i = 0; i < arr.length; i += 1) {
            arr[i] = (i * 17 + 42) & 0xff;
          }
          return arr;
        },
      },
    });

    const id = generateSafeId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('falls back cleanly even when global crypto is completely missing', () => {
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      value: undefined,
    });

    const a = generateSafeId();
    const b = generateSafeId();
    expect(a).toMatch(/^id-/);
    expect(a).not.toBe(b);
  });
});
