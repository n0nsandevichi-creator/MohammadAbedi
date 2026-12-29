import { describe, it, expect, vi } from 'vitest';
import {
  AppError,
  ValidationError,
  NotFoundError,
  DuplicateError,
  ServiceNotFoundError,
  DuplicateRegistrationError,
  ErrorHandler
} from '../../../src/core/errors.js';

describe('AppError', () => {
  it('sets code, message, details, ISO timestamp', () => {
    const e = new AppError('MY_CODE', 'boom', { x: 1 });
    expect(e.code).toBe('MY_CODE');
    expect(e.message).toBe('boom');
    expect(e.details).toEqual({ x: 1 });
    expect(e.name).toBe('AppError');
    expect(() => new Date(e.timestamp).toISOString()).not.toThrow();
  });
});

describe('Error subtypes', () => {
  it('ValidationError has VALIDATION_ERROR code', () => {
    expect(new ValidationError('bad').code).toBe('VALIDATION_ERROR');
  });

  it('NotFoundError has NOT_FOUND code', () => {
    expect(new NotFoundError('missing').code).toBe('NOT_FOUND');
  });

  it('DuplicateError has DUPLICATE code', () => {
    expect(new DuplicateError('dup').code).toBe('DUPLICATE');
  });

  it('ServiceNotFoundError has SERVICE_NOT_FOUND and details.serviceName', () => {
    const e = new ServiceNotFoundError('db');
    expect(e.code).toBe('SERVICE_NOT_FOUND');
    expect(e.details.serviceName).toBe('db');
  });

  it('DuplicateRegistrationError has DUPLICATE_REGISTRATION and details.serviceName', () => {
    const e = new DuplicateRegistrationError('db');
    expect(e.code).toBe('DUPLICATE_REGISTRATION');
    expect(e.details.serviceName).toBe('db');
  });
});

describe('ErrorHandler', () => {
  it('handles registered error codes', () => {
    const logger = { error: vi.fn() };
    const h = new ErrorHandler(logger);
    h.register('VALIDATION_ERROR', (e) => ({ handled: true, code: e.code }));
    const out = h.handle(new ValidationError('bad'));
    expect(out.handled).toBe(true);
    expect(out.code).toBe('VALIDATION_ERROR');
  });

  it('unregistered errors return handled=false', () => {
    const logger = { error: vi.fn() };
    const h = new ErrorHandler(logger);
    const out = h.handle(new AppError('UNKNOWN', 'x'));
    expect(out.handled).toBe(false);
    expect(out.code).toBe('UNKNOWN');
  });

  it('sanitizes long numeric sequences in message', () => {
    const logger = { error: vi.fn() };
    const h = new ErrorHandler(logger);
    h.handle(new AppError('X', 'card 6037991234567890 leaked'));
    const logged = logger.error.mock.calls[0][1];
    expect(logged.message).toContain('[REDACTED_NUMBER]');
    expect(logged.message).not.toContain('6037991234567890');
  });
});
