import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { IndexedDBStorage } from '../../../src/core/storage/adapters/indexeddb.js';

describe('IndexedDBStorage', () => {
  let storage;

  beforeEach(async () => {
    storage = new IndexedDBStorage();
    await storage.init();
  });

  afterEach(async () => {
    await storage.close();
    await new Promise((resolve) => {
      const req = indexedDB.deleteDatabase('deepseekcode');
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    });
  });

  it('put and get work', async () => {
    await storage.put('meta', { key: 'k1', value: 'v1' });
    const rec = await storage.get('meta', 'k1');
    expect(rec.value).toBe('v1');
  });

  it('get returns null for missing key', async () => {
    const rec = await storage.get('meta', 'missing');
    expect(rec).toBeNull();
  });

  it('add rejects duplicate', async () => {
    await storage.add('meta', { key: 'k1', value: 'v1' });
    await expect(storage.add('meta', { key: 'k1', value: 'v2' })).rejects.toThrow();
  });

  it('remove deletes record', async () => {
    await storage.put('meta', { key: 'k1', value: 'v1' });
    await storage.remove('meta', 'k1');
    expect(await storage.get('meta', 'k1')).toBeNull();
  });

  it('query filters with where', async () => {
    await storage.put('meta', { key: 'a', group: 'g1' });
    await storage.put('meta', { key: 'b', group: 'g2' });
    const rows = await storage.query('meta', { where: { group: 'g1' } });
    expect(rows.length).toBe(1);
  });

  it('unknown store throws', async () => {
    await expect(storage.get('nope', 'k1')).rejects.toThrow();
  });
});
