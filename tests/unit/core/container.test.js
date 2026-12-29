import { describe, it, expect, beforeEach } from 'vitest';
import { Container } from '../../../src/core/container.js';
import {
  ServiceNotFoundError,
  DuplicateRegistrationError
} from '../../../src/core/errors.js';

describe('Container', () => {
  let c;

  beforeEach(() => {
    c = new Container();
  });

  it('registers and resolves a service', () => {
    c.register('a', () => ({ value: 42 }));
    expect(c.resolve('a')).toEqual({ value: 42 });
  });

  it('caches singleton by default', () => {
    let count = 0;
    c.register('counter', () => ({ n: ++count }));
    const a = c.resolve('counter');
    const b = c.resolve('counter');
    expect(a).toBe(b);
    expect(count).toBe(1);
  });

  it('non-singleton creates new instance each time', () => {
    let count = 0;
    c.register('factory', () => ({ n: ++count }), { singleton: false });
    const a = c.resolve('factory');
    const b = c.resolve('factory');
    expect(a).not.toBe(b);
    expect(count).toBe(2);
  });

  it('unknown service throws ServiceNotFoundError', () => {
    expect(() => c.resolve('nope')).toThrow(ServiceNotFoundError);
  });

  it('duplicate registration throws DuplicateRegistrationError', () => {
    c.register('dup', () => 1);
    expect(() => c.register('dup', () => 2)).toThrow(DuplicateRegistrationError);
  });

  it('has() reports correctly', () => {
    expect(c.has('x')).toBe(false);
    c.register('x', () => 1);
    expect(c.has('x')).toBe(true);
  });

  it('empty name throws TypeError', () => {
    expect(() => c.register('', () => 1)).toThrow(TypeError);
  });

  it('non-function factory throws TypeError', () => {
    expect(() => c.register('x', 'not-a-fn')).toThrow(TypeError);
  });

  it('factory receives container', () => {
    c.register('base', () => ({ v: 1 }));
    c.register('derived', (container) => ({ base: container.resolve('base') }));
    const d = c.resolve('derived');
    expect(d.base).toEqual({ v: 1 });
  });

  it('reset clears all state', () => {
    c.register('x', () => 1);
    c.resolve('x');
    c.reset();
    expect(c.has('x')).toBe(false);
    expect(() => c.resolve('x')).toThrow(ServiceNotFoundError);
  });
});
