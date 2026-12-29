export const DB_NAME = 'deepseekcode';
export const DB_VERSION = 1;

export const STORES = {
  meta: { keyPath: 'key', tenantScoped: false, branchScoped: false },
  settings: { keyPath: 'key', tenantScoped: false, branchScoped: false }
};

export function validateStoreDef(name, def) {
  if (typeof name !== 'string' || name.length === 0) {throw new TypeError('schema: store name must be non-empty string');}
  if (!def || typeof def !== 'object') {throw new TypeError(`schema: store "${name}" must be an object`);}
  if (typeof def.keyPath !== 'string' || def.keyPath.length === 0) {throw new TypeError(`schema: store "${name}" needs keyPath`);}
  if (def.indexes && !Array.isArray(def.indexes)) {throw new TypeError(`schema: store "${name}".indexes must be array`);}
  return true;
}

export function listStores() { return Object.keys(STORES); }
