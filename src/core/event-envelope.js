/**
 * Event Envelope Contract — Core
 * قانون: هر رویداد باید شناسه یکتا و idempotency key داشته باشد.
 */

const REQUIRED = ['id', 'type', 'version', 'occurredAt', 'idempotencyKey', 'payload'];

export function createEventEnvelope({
  id,
  type,
  version = 1,
  occurredAt = new Date().toISOString(),
  idempotencyKey,
  tenantId = null,
  correlationId = null,
  causationId = null,
  payload = {},
  metadata = {}
} = {}) {
  const envelope = {
    id: id || generateId(),
    type,
    version,
    occurredAt,
    idempotencyKey: idempotencyKey || id,
    tenantId,
    correlationId,
    causationId,
    payload,
    metadata
  };

  if (!envelope.idempotencyKey) {
    envelope.idempotencyKey = envelope.id;
  }

  validateEnvelope(envelope);
  return Object.freeze(envelope);
}

export function validateEnvelope(env) {
  if (!env || typeof env !== 'object') {
    throw new TypeError('EventEnvelope must be an object');
  }
  for (const k of REQUIRED) {
    if (env[k] === undefined || env[k] === null || env[k] === '') {
      throw new TypeError(`EventEnvelope missing required field: ${k}`);
    }
  }
  if (typeof env.type !== 'string') {
    throw new TypeError('EventEnvelope.type must be string');
  }
  if (typeof env.version !== 'number' || env.version < 1) {
    throw new TypeError('EventEnvelope.version must be >= 1');
  }
  return true;
}

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'evt_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}
