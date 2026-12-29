import { describe, it, expect, vi } from 'vitest';
import { Logger, redact } from '../../../src/core/logger.js';

describe('redact', () => {
  it('redacts sensitive keys', () => {
    const out = redact({ password: 'p', name: 'ali' });
    expect(out.password).toBe('[REDACTED]');
    expect(out.name).toBe('ali');
  });

  it('redacts long numeric strings', () => {
    const out = redact({ note: 'call 09121234567 now' });
    expect(out.note).toContain('[REDACTED]');
    expect(out.note).not.toContain('09121234567');
  });

  it('redacts bearer tokens', () => {
    const out = redact({ header: 'Bearer abc.def.ghi' });
    expect(out.header).toContain('[REDACTED]');
  });

  it('redacts emails', () => {
    const out = redact({ contact: 'user@example.com' });
    expect(out.contact).toContain('[REDACTED]');
  });

  it('handles nested objects', () => {
    const out = redact({ user: { phone: '09120000000', name: 'x' } });
    expect(out.user.phone).toBe('[REDACTED]');
    expect(out.user.name).toBe('x');
  });

  it('handles arrays', () => {
    const out = redact({ items: ['09120000000', 'ok'] });
    expect(out.items[0]).toBe('[REDACTED]');
    expect(out.items[1]).toBe('ok');
  });

  it('returns primitives as-is', () => {
    expect(redact(42)).toBe(42);
    expect(redact(null)).toBeNull();
    expect(redact(undefined)).toBeUndefined();
  });
});

describe('Logger', () => {
  it('emits structured line to sink', () => {
    const sink = { info: vi.fn(), error: vi.fn() };
    const log = new Logger({ sink });
    log.info('test.event', { password: 'secret', ok: true });
    expect(sink.info).toHaveBeenCalledOnce();
    const arg = sink.info.mock.calls[0][0];
    expect(arg.event).toBe('test.event');
    expect(arg.password).toBe('[REDACTED]');
    expect(arg.ok).toBe(true);
    expect(arg.level).toBe('info');
    expect(arg.ts).toBeTruthy();
  });

  it('child inherits context', () => {
    const sink = { info: vi.fn() };
    const log = new Logger({ sink, context: { app: 'deepseekcode' } });
    const child = log.child({ tenant: 't1' });
    child.info('x', { a: 1 });
    const arg = sink.info.mock.calls[0][0];
    expect(arg.app).toBe('deepseekcode');
    expect(arg.tenant).toBe('t1');
    expect(arg.a).toBe(1);
  });

  it('uses error level for error()', () => {
    const sink = { error: vi.fn() };
    const log = new Logger({ sink });
    log.error('boom', { code: 'X' });
    expect(sink.error).toHaveBeenCalledOnce();
  });

  it('handles missing data gracefully', () => {
    const sink = { warn: vi.fn() };
    const log = new Logger({ sink });
    log.warn('no-data');
    expect(sink.warn).toHaveBeenCalledOnce();
    const arg = sink.warn.mock.calls[0][0];
    expect(arg.event).toBe('no-data');
    expect(arg.level).toBe('warn');
  });
});
