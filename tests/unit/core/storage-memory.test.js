import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryStorage } from '../../../src/core/storage/adapters/memory.js';

describe('MemoryStorage', () => {
  let storage;

  beforeEach(async () => {
    storage = new MemoryStorage();
    await storage.init();
  });

  it('put stores a record and get retrieves it', async () => {
    await storage.put('meta', { key: 'k1', value: 'v1' });
    const rec = await storage.get('meta', 'k1');
    expect(rec).toEqual({ key: 'k1', value: 'v1' });
  });

  it('get returns null for missing key', async () => {
    const rec = await storage.get('meta', 'nope');
    expect(rec).toBeNull();
  });

  it('add rejects duplicate key', async () => {
    await storage.add('meta', { key: 'k1', value: 'v1' });
    await expect(storage.add('meta', { key: 'k1', value: 'v2' })).rejects.toThrow();
  });

  it('remove deletes existing key', async () => {
    await storage.put('meta', { key: 'k1', value: 'v1' });
    const ok = await storage.remove('meta', 'k1');
    expect(ok).toBe(true);
    expect(await storage.get('meta', 'k1')).toBeNull();
  });

  it('query filters with where', async () => {
    await storage.put('meta', { key: 'a', group: 'g1', v: 1 });
    await storage.put('meta', { key: 'b', group: 'g2', v: 2 });
    await storage.put('meta', { key: 'c', group: 'g1', v: 3 });
    const rows = await storage.query('meta', { where: { group: 'g1' } });
    expect(rows.length).toBe(2);
  });

  it('transaction rolls back on error', async () => {
    await storage.put('meta', { key: 'k1', value: 'old' });
    await expect(storage.transaction(['meta'], 'readwrite', async (tx) => {
      await tx.put('meta', { key: 'k1', value: 'new' });
      throw new Error('boom');
    })).rejects.toThrow('boom');
    const rec = await storage.get('meta', 'k1');
    expect(rec.value).toBe('old');
  });

  it('subscribe receives put events', async () => {
    const events = [];
    const unsub = storage.subscribe('meta', {}, (ev) => events.push(ev));
    await storage.put('meta', { key: 'k1', value: 'v1' });
    expect(events.length).toBe(1);
    expect(events[0].op).toBe('put');
    unsub();
  });

  it('unknown store throws', async () => {
    await expect(storage.get('nope', 'k1')).rejects.toThrow();
  });

  it('transaction validates context for each store', async () => {
    await expect(storage.transaction(['meta'], 'readwrite', async () => {})).resolves.toBeUndefined();
  });
});
