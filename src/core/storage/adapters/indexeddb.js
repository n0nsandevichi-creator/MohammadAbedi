import { Storage, StorageError, assertContextForStore } from '../storage.js';
import { DB_NAME, DB_VERSION, STORES } from '../schema.js';
import { makeTenantKey, makeBranchKey } from '../key_codec.js';

export class IndexedDBStorage extends Storage {
  #db = null;
  #subscribers = new Map();

  constructor() {
    super();
    for (const name of Object.keys(STORES)) {
      this.#subscribers.set(name, new Set());
    }
  }

  async init() {
    if (this.#db) { return; }
    this.#db = await new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const [name, def] of Object.entries(STORES)) {
          if (!db.objectStoreNames.contains(name)) {
            const store = db.createObjectStore(name, { keyPath: def.keyPath });
            for (const idx of def.indexes || []) {
              store.createIndex(idx, idx, { unique: false });
            }
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  #requireDb() {
    if (!this.#db) { throw new StorageError('STORAGE_001', 'IndexedDB adapter not initialized'); }
    return this.#db;
  }

  #keyFor(storeName, record, context) {
    const def = STORES[storeName];
    const id = record[def.keyPath];
    if (id === undefined || id === null) {
      throw new StorageError('STORAGE_003', 'Record is missing keyPath "' + def.keyPath + '"', { storeName });
    }
    if (def.branchScoped) { return makeBranchKey(context.tenantId, context.branchId, String(id)); }
    if (def.tenantScoped) { return makeTenantKey(context.tenantId, String(id)); }
    return String(id);
  }

  #notify(storeName, _event) {
    const set = this.#subscribers.get(storeName);
    if (!set) { return; }
    for (const fn of set) {
      try { fn();
      } catch (err) { console.warn('indexeddb listener error', err); }
    }
  }

  async get(storeName, key, context = {}) {
    assertContextForStore(storeName, context);
    const db = this.#requireDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(String(key));
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
  }

  async put(storeName, record, context = {}) {
    assertContextForStore(storeName, context);
    const db = this.#requireDb();
    const key = this.#keyFor(storeName, record, context);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put({ ...record, [STORES[storeName].keyPath]: key });
      req.onsuccess = () => {
        this.#notify(storeName, { op: 'put', key, record: { ...record } });
        resolve(req.result);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async add(storeName, record, context = {}) {
    assertContextForStore(storeName, context);
    const db = this.#requireDb();
    const key = this.#keyFor(storeName, record, context);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).add({ ...record, [STORES[storeName].keyPath]: key });
      req.onsuccess = () => {
        this.#notify(storeName, { op: 'add', key, record: { ...record } });
        resolve(req.result);
      };
      req.onerror = () => reject(new StorageError('STORAGE_004', 'Duplicate key in "' + storeName + '"', { storeName, key }));
    });
  }

  async remove(storeName, key, context = {}) {
    assertContextForStore(storeName, context);
    const db = this.#requireDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const checkReq = store.get(String(key));
      checkReq.onsuccess = () => {
        const existed = checkReq.result !== undefined;
        const delReq = store.delete(String(key));
        delReq.onsuccess = () => {
          if (existed) { this.#notify(storeName, { op: 'remove', key: String(key) }); }
          resolve(existed);
        };
        delReq.onerror = () => reject(delReq.error);
      };
      checkReq.onerror = () => reject(checkReq.error);
    });
  }

  async query(storeName, querySpec = {}, context = {}) {
    assertContextForStore(storeName, context);
    const db = this.#requireDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => {
        let results = req.result || [];
        if (querySpec.where) {
          results = results.filter((rec) => Object.entries(querySpec.where).every(([k, v]) => rec[k] === v));
        }
        if (querySpec.sortBy) {
          const dir = querySpec.sortDir === 'desc' ? -1 : 1;
          results.sort((a, b) => {
            const av = a[querySpec.sortBy], bv = b[querySpec.sortBy];
            if (av < bv) { return -1 * dir; }
            if (av > bv) { return 1 * dir; }
            return 0;
          });
        }
        if (querySpec.limit) { results = results.slice(0, querySpec.limit); }
        resolve(results);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async transaction(storeNames, mode, callback, context = {}) {
    for (const name of storeNames) { assertContextForStore(name, context); }
    const db = this.#requireDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeNames, mode);
      let result;
      try {
        result = callback({
          get: (s, k) => new Promise((res, rej) => { const r = tx.objectStore(s).get(String(k)); r.onsuccess = () => res(r.result ?? null); r.onerror = () => rej(r.error); }),
          put: (s, rec) => new Promise((res, rej) => { const r = tx.objectStore(s).put(rec); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }),
          add: (s, rec) => new Promise((res, rej) => { const r = tx.objectStore(s).add(rec); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }),
          remove: (s, k) => new Promise((res, rej) => { const r = tx.objectStore(s).delete(String(k)); r.onsuccess = () => res(true); r.onerror = () => rej(r.error); })
        });
      } catch (err) { tx.abort(); reject(err); return; }
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('tx aborted'));
    });
  }

  subscribe(storeName, _querySpec, listener, _context = {}) {
    const set = this.#subscribers.get(storeName);
    if (!set) { throw new StorageError('STORAGE_003', 'Unknown store: ' + storeName, { storeName }); }
    set.add(listener);
    return () => set.delete(listener);
  }

  async close() {
    if (this.#db) { this.#db.close(); this.#db = null; }
  }
}
