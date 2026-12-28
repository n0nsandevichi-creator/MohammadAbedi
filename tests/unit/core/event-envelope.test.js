import { describe, it, expect } from 'vitest';
import {
  createEventEnvelope,
  validateEnvelope
} from '../../../src/core/event-envelope.js';

describe('EventEnvelope', () => {
  it('creates envelope with required fields', () => {
    const e = createEventEnvelope({ type: 'customer.created', payload: { id: 1 } });
    expect(e.id).toBeTruthy();
    expect(e.idempotencyKey).toBe(e.id);
    expect(e.version).toBe(1);
    expect(e.type).toBe('customer.created');
    expect(e.payload).toEqual({ id: 1 });
    expect(e.occurredAt).toBeTruthy();
  });

  it('freezes envelope', () => {
    const e = createEventEnvelope({ type: 'x', payload: {} });
    expect(Object.isFrozen(e)).toBe(true);
  });

  it('uses provided idempotencyKey', () => {
    const e = createEventEnvelope({ type: 'x', payload: {}, idempotencyKey: 'k1' });
    expect(e.idempotencyKey).toBe('k1');
  });

  it('throws if type missing', () => {
    expect(() => createEventEnvelope({ payload: {} })).toThrow();
  });

  it('defaults payload to empty object', () => {
    const e = createEventEnvelope({ type: 'x' });
    expect(e.payload).toEqual({});
  });

  it('throws if version invalid', () => {
    expect(() => createEventEnvelope({ type: 'x', payload: {}, version: 0 })).toThrow();
  });

  it('validateEnvelope accepts valid envelope', () => {
    const e = createEventEnvelope({ type: 'y', payload: {} });
    expect(validateEnvelope(e)).toBe(true);
  });

  it('validateEnvelope rejects non-object', () => {
    expect(() => validateEnvelope(null)).toThrow();
    expect(() => validateEnvelope('x')).toThrow();
  });

  it('validateEnvelope rejects missing field', () => {
    expect(() => validateEnvelope({ type: 'x' })).toThrow();
  });

  it('two envelopes have distinct ids', () => {
    const a = createEventEnvelope({ type: 'x', payload: {} });
    const b = createEventEnvelope({ type: 'x', payload: {} });
    expect(a.id).not.toBe(b.id);
  });

  it('preserves optional metadata fields', () => {
    const e = createEventEnvelope({
      type: 'x',
      payload: { a: 1 },
      tenantId: 't1',
      correlationId: 'c1',
      causationId: 'ca1',
      metadata: { source: 'test' }
    });
    expect(e.tenantId).toBe('t1');
    expect(e.correlationId).toBe('c1');
    expect(e.causationId).toBe('ca1');
    expect(e.metadata).toEqual({ source: 'test' });
  });
});
