import { describe, it, expect } from 'vitest';
import { DB_NAME, DB_VERSION, STORES, validateStoreDef, listStores } from '../../../src/core/storage/schema.js';

describe('schema', () => {
  it('DB_NAME is non-empty', () => {
    expect(typeof DB_NAME).toBe('string');
    expect(DB_NAME.length).toBeGreaterThan(0);
  });

  it('DB_VERSION is a positive integer', () => {
    expect(Number.isInteger(DB_VERSION)).toBe(true);
    expect(DB_VERSION).toBeGreaterThan(0);
  });

  it('STORES defines meta and settings', () => {
    expect(STORES.meta).toBeDefined();
    expect(STORES.settings).toBeDefined();
    expect(STORES.meta.keyPath).toBe('key');
  });

  it('validateStoreDef accepts valid def', () => {
    expect(validateStoreDef('test', { keyPath: 'id' })).toBe(true);
  });

  it('validateStoreDef rejects empty name', () => {
    expect(() => validateStoreDef('', { keyPath: 'id' })).toThrow();
  });

  it('validateStoreDef rejects missing keyPath', () => {
    expect(() => validateStoreDef('test', {})).toThrow();
  });

  it('listStores returns array of names', () => {
    const names = listStores();
    expect(Array.isArray(names)).toBe(true);
    expect(names.length).toBeGreaterThan(0);
  });
});
