const SEP = String.fromCharCode(31);

function assertNonEmpty(value, label) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`key_codec: ${label} must be non-empty string`);
  }
  if (value.includes(SEP)) {
    throw new TypeError(`key_codec: ${label} must not contain separator`);
  }
}

export function makeTenantKey(tenantId, id) {
  assertNonEmpty(tenantId, 'tenantId');
  assertNonEmpty(id, 'id');
  return `${tenantId}${SEP}${id}`;
}

export function makeBranchKey(tenantId, branchId, id) {
  assertNonEmpty(tenantId, 'tenantId');
  assertNonEmpty(branchId, 'branchId');
  assertNonEmpty(id, 'id');
  return `${tenantId}${SEP}${branchId}${SEP}${id}`;
}

export function parseKey(key) {
  if (typeof key !== 'string' || key.length === 0) {throw new TypeError('key_codec: key must be non-empty string');}
  const parts = key.split(SEP);
  if (parts.length === 2) {return { tenantId: parts[0], branchId: null, id: parts[1] };}
  if (parts.length === 3) {return { tenantId: parts[0], branchId: parts[1], id: parts[2] };}
  throw new TypeError(`key_codec: invalid key shape (parts=${parts.length})`);
}

export function getTenantId(key) { return parseKey(key).tenantId; }
export function getBranchId(key) { return parseKey(key).branchId; }
