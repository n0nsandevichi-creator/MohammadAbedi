import { Storage, StorageError, assertContextForStore } from '../storage.js';
import { DB_NAME, DB_VERSION, STORES } from '../schema.js';

export class IndexedDBStorage extends Storage {
  #db = null;

  async init() {
    if (this.#db) {return;}
    this.#db = await new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const [name, def] of Object.entries(STORES)) {
          if (!db.objectStoreNames.contains(name)) {
            const store = db.createObjectStore(name, { keyPath: def.keyPath });
            for (const idx of def.indexes || []) {store.createIndex(idx, idx, { unique: false });}
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  #requireDb() {
    if (!this.#db) {throw new StorageError('STORAGE_001', 'IndexedDB adapter not initialized');}
    return this.#db;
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
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async add(storeName, record, context = {}) {
    assertContextForStore(storeName, context);
    const db = this.#requireDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).add(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async remove(storeName, key, context = {}) {
    assertContextForStore(storeName, context);
    const db = this.#requireDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).delete(String(key));
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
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
        if (querySpec.where) {results = results.filter((rec) => Object.entries(querySpec.where).every(([k, v]) => rec[k] === v));}
        if (querySpec.limit) {results = results.slice(0, querySpec.limit);}
        resolve(results);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async transaction(storeNames, mode, callback, _context = {}) {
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

  subscribe() {
    throw new StorageError('STORAGE_001', 'subscribe() is not implemented in IndexedDB adapter yet');
  }

  async close() {
    if (this.#db) { this.#db.close(); this.#db = null; }
  }
}
