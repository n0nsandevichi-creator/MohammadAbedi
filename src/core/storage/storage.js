import { STORES, validateStoreDef } from './schema.js';

export class StorageError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.details = details;
  }
}

export class Storage {
  constructor() {
    if (new.target === Storage) {throw new TypeError('Storage is abstract; instantiate an adapter');}
  }
  async init() { throw new Error('not implemented'); }
  async get() { throw new Error('not implemented'); }
  async put() { throw new Error('not implemented'); }
  async add() { throw new Error('not implemented'); }
  async remove() { throw new Error('not implemented'); }
  async query() { throw new Error('not implemented'); }
  async transaction() { throw new Error('not implemented'); }
  subscribe() { throw new Error('not implemented'); }
  async close() { throw new Error('not implemented'); }
}

export function assertContextForStore(storeName, context) {
  const def = STORES[storeName];
  if (!def) {throw new StorageError('STORAGE_003', `Unknown store: ${storeName}`, { storeName });}
  validateStoreDef(storeName, def);
  if (def.tenantScoped && (!context || typeof context.tenantId !== 'string' || context.tenantId.length === 0)) {throw new StorageError('TENANT_001', `Store "${storeName}" is tenant-scoped; context.tenantId is required`, { storeName });}
  if (def.branchScoped && (!context || typeof context.branchId !== 'string' || context.branchId.length === 0)) {throw new StorageError('TENANT_001', `Store "${storeName}" is branch-scoped; context.branchId is required`, { storeName });}
  return def;
}
