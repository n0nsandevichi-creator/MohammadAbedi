import { describe, it, expect } from 'vitest';
import { validate, assertValid, rules } from '../../../src/core/validator.js';
import { ValidationError } from '../../../src/core/errors.js';

describe('Validator', () => {
  it('passes valid input', () => {
    const r = validate(
      { name: 'Ali', age: 30 },
      { name: [rules.required, rules.string], age: [rules.required, rules.integer, rules.positive] }
    );
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual([]);
  });

  it('reports missing required field', () => {
    const r = validate({}, { name: [rules.required] });
    expect(r.ok).toBe(false);
    expect(r.errors[0].code).toBe('REQUIRED');
  });

  it('reports multiple violations', () => {
    const r = validate(
      { name: 123, age: -1 },
      { name: [rules.string], age: [rules.integer, rules.nonNegative] }
    );
    expect(r.errors.length).toBe(2);
  });

  it('assertValid throws ValidationError', () => {
    expect(() => assertValid({}, { x: [rules.required] })).toThrow(ValidationError);
  });

  it('assertValid returns result when valid', () => {
    const r = assertValid({ x: 'ok' }, { x: [rules.required, rules.string] });
    expect(r.ok).toBe(true);
  });

  it('oneOf rule rejects unknown value', () => {
    const r = validate({ unit: 'USD' }, { unit: [rules.oneOf(['IRR', 'IRT'])] });
    expect(r.ok).toBe(false);
    expect(r.errors[0].code).toBe('NOT_IN_ENUM');
  });

  it('oneOf rule accepts known value', () => {
    const r = validate({ unit: 'IRR' }, { unit: [rules.oneOf(['IRR', 'IRT'])] });
    expect(r.ok).toBe(true);
  });

  it('minLength and maxLength', () => {
    const r1 = validate({ a: 'ab' }, { a: [rules.minLength(3)] });
    expect(r1.ok).toBe(false);
    const r2 = validate({ a: 'abcd' }, { a: [rules.maxLength(3)] });
    expect(r2.ok).toBe(false);
    const r3 = validate({ a: 'abc' }, { a: [rules.minLength(3), rules.maxLength(3)] });
    expect(r3.ok).toBe(true);
  });

  it('pattern rule', () => {
    const re = /^[A-Z]{2}\d{2}$/;
    expect(validate({ code: 'AB12' }, { code: [rules.pattern(re)] }).ok).toBe(true);
    expect(validate({ code: 'ab12' }, { code: [rules.pattern(re)] }).ok).toBe(false);
  });

  it('number rule rejects NaN and Infinity', () => {
    expect(validate({ n: Number.NaN }, { n: [rules.number] }).ok).toBe(false);
    expect(validate({ n: Number.POSITIVE_INFINITY }, { n: [rules.number] }).ok).toBe(false);
  });

  it('assertValid attaches errors to ValidationError.details', () => {
    try {
      assertValid({}, { x: [rules.required] });
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationError);
      expect(Array.isArray(e.details.errors)).toBe(true);
      expect(e.details.errors[0].field).toBe('x');
    }
  });
});
