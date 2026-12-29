import { describe, it, expect } from 'vitest';
import { makeTenantKey, makeBranchKey, parseKey, getTenantId, getBranchId } from '../../../src/core/storage/key_codec.js';

describe('key_codec', () => {
  it('makeTenantKey builds tenant:key', () => {
    const k = makeTenantKey('t1', 'id1');
    expect(k).toBe('t1' + String.fromCharCode(31) + 'id1');
  });

  it('makeBranchKey builds tenant:branch:key', () => {
    const k = makeBranchKey('t1', 'b1', 'id1');
    expect(k).toBe('t1' + String.fromCharCode(31) + 'b1' + String.fromCharCode(31) + 'id1');
  });

  it('parseKey returns tenant-scoped parts', () => {
    const k = makeTenantKey('t1', 'id1');
    expect(parseKey(k)).toEqual({ tenantId: 't1', branchId: null, id: 'id1' });
  });

  it('parseKey returns branch-scoped parts', () => {
    const k = makeBranchKey('t1', 'b1', 'id1');
    expect(parseKey(k)).toEqual({ tenantId: 't1', branchId: 'b1', id: 'id1' });
  });

  it('getTenantId returns tenant', () => {
    expect(getTenantId(makeTenantKey('t1', 'id1'))).toBe('t1');
  });

  it('getBranchId returns branch or null', () => {
    expect(getBranchId(makeBranchKey('t1', 'b1', 'id1'))).toBe('b1');
    expect(getBranchId(makeTenantKey('t1', 'id1'))).toBeNull();
  });

  it('throws on empty tenantId', () => {
    expect(() => makeTenantKey('', 'id1')).toThrow();
  });

  it('throws on empty id', () => {
    expect(() => makeTenantKey('t1', '')).toThrow();
  });

  it('throws when key contains separator', () => {
    const sep = String.fromCharCode(31);
    expect(() => makeTenantKey('t' + sep, 'id1')).toThrow();
  });

  it('parseKey throws on invalid shape', () => {
    expect(() => parseKey('onlyonepart')).toThrow();
  });
});
