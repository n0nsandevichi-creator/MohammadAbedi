import { describe, it, expect } from 'vitest';
import * as Core from '../../../src/core/index.js';

describe('Core index re-exports', () => {
  it('exports error classes', () => {
    expect(typeof Core.AppError).toBe('function');
    expect(typeof Core.ValidationError).toBe('function');
    expect(typeof Core.NotFoundError).toBe('function');
    expect(typeof Core.DuplicateError).toBe('function');
    expect(typeof Core.ServiceNotFoundError).toBe('function');
    expect(typeof Core.DuplicateRegistrationError).toBe('function');
    expect(typeof Core.ErrorHandler).toBe('function');
  });

  it('exports logger', () => {
    expect(typeof Core.Logger).toBe('function');
    expect(typeof Core.redact).toBe('function');
  });

  it('exports container', () => {
    expect(typeof Core.Container).toBe('function');
  });

  it('exports validator', () => {
    expect(typeof Core.validate).toBe('function');
    expect(typeof Core.assertValid).toBe('function');
    expect(typeof Core.rules).toBe('object');
  });

  it('exports event envelope', () => {
    expect(typeof Core.createEventEnvelope).toBe('function');
    expect(typeof Core.validateEnvelope).toBe('function');
  });
});
