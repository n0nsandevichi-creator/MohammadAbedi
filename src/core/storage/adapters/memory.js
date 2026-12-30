import { Storage, StorageError, assertContextForStore } from '../storage.js';
import { STORES } from '../schema.js';
import { makeTenantKey, makeBranchKey } from '../key_codec.js';

export class MemoryStorage extends Storage {
  #data = new Map();
  #subscribers = new Map();

  constructor() {
    super();
    for (const name of Object.keys(STORES)) {
      this.#data.set(name, new Map());
      this.#subscribers.set(name, new Set());
    }
  }

  async init() {}

  #store(name) {
    const s = this.#data.get(name);
    if (!s) { throw new StorageError('STORAGE_003', `Unknown store: ${name}`, { storeName: name }); }
    return s;
  }

  #keyFor(storeName, record, context) {
    const def = STORES[storeName];
    const id = record[def.keyPath];
    if (id === undefined || id === null) { throw new StorageError('STORAGE_003', `Record is missing keyPath "${def.keyPath}"`, { storeName }); }
    if (def.branchScoped) { return makeBranchKey(context.tenantId, context.branchId, String(id)); }
    if (def.tenantScoped) { return makeTenantKey(context.tenantId, String(id)); }
    return String(id);
  }

  async get(storeName, key, context = {}) {
    assertContextForStore(storeName, context);
    return this.#store(storeName).get(String(key)) ?? null;
  }

  async put(storeName, record, context = {}) {
    assertContextForStore(storeName, context);
    const store = this.#store(storeName);
    const key = this.#keyFor(storeName, record, context);
    store.set(key, { ...record });
    this.#notify(storeName, { op: 'put', key, record: { ...record } });
    return key;
  }

  async add(storeName, record, context = {}) {
    assertContextForStore(storeName, context);
    const store = this.#store(storeName);
    const key = this.#keyFor(storeName, record, context);
    if (store.has(key)) { throw new StorageError('STORAGE_004', `Duplicate key in "${storeName}"`, { storeName, key }); }
    store.set(key, { ...record });
    this.#notify(storeName, { op: 'add', key, record: { ...record } });
    return key;
  }

  async remove(storeName, key, context = {}) {
    assertContextForStore(storeName, context);
    const store = this.#store(storeName);
    const existed = store.delete(String(key));
    if (existed) { this.#notify(storeName, { op: 'remove', key: String(key) }); }
    return existed;
  }

  async query(storeName, querySpec = {}, context = {}) {
    assertContextForStore(storeName, context);
    const store = this.#store(storeName);
    let results = [...store.values()];
    if (querySpec.where) { results = results.filter((rec) => Object.entries(querySpec.where).every(([k, v]) => rec[k] === v)); }
    if (querySpec.sortBy) {
      const dir = querySpec.sortDir === 'desc' ? -1 : 1;
      results.sort((a, b) => { const av = a[querySpec.sortBy], bv = b[querySpec.sortBy]; if (av < bv) { return -1 * dir; } if (av > bv) { return 1 * dir; } return 0; });
    }
    if (querySpec.limit) { results = results.slice(0, querySpec.limit); }
    return results;
  }

  async transaction(storeNames, _mode, callback, context = {}) {
    for (const name of storeNames) { assertContextForStore(name, context); }
    const snapshot = new Map();
    for (const name of storeNames) { snapshot.set(name, new Map(this.#store(name))); }
    try {
      const tx = { get: (s, k) => this.get(s, k, context), put: (s, r) => this.put(s, r, context), add: (s, r) => this.add(s, r, context), remove: (s, k) => this.remove(s, k, context) };
      return await callback(tx);
    } catch (err) {
      for (const [name, snap] of snapshot) { this.#data.set(name, snap); }
      throw err;
    }
  }

  subscribe(storeName, _querySpec, listener, _context = {}) {
    const set = this.#subscribers.get(storeName);
    if (!set) { throw new StorageError('STORAGE_003', `Unknown store: ${storeName}`, { storeName }); }
    set.add(listener);
    return () => set.delete(listener);
  }

  #notify(storeName, event) {
    const set = this.#subscribers.get(storeName);
    if (!set) { return; }
    for (const fn of set) { try { fn(event); } catch { /* listener errors must not break writes */ } }
  }

  async close() {}
}
