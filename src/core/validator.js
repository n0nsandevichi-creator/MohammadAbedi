/**
 * Validator — قواعد اعتبارسنجی پایه.
 * خروجی: { ok: boolean, errors: Array<{field, code, message}> }
 */

import { ValidationError } from './errors.js';

export const rules = {
  required: (v) => (v !== undefined && v !== null && v !== '' ? null : 'REQUIRED'),
  string: (v) => (typeof v === 'string' ? null : 'NOT_STRING'),
  number: (v) => (typeof v === 'number' && Number.isFinite(v) ? null : 'NOT_NUMBER'),
  integer: (v) => (Number.isInteger(v) ? null : 'NOT_INTEGER'),
  positive: (v) => (typeof v === 'number' && v > 0 ? null : 'NOT_POSITIVE'),
  nonNegative: (v) => (typeof v === 'number' && v >= 0 ? null : 'NEGATIVE'),
  minLength: (n) => (v) => (typeof v === 'string' && v.length >= n ? null : 'TOO_SHORT'),
  maxLength: (n) => (v) => (typeof v === 'string' && v.length <= n ? null : 'TOO_LONG'),
  pattern: (re) => (v) => (typeof v === 'string' && re.test(v) ? null : 'PATTERN_MISMATCH'),
  oneOf: (list) => (v) => (list.includes(v) ? null : 'NOT_IN_ENUM')
};

export function validate(input, schema) {
  const errors = [];
  for (const [field, fieldRules] of Object.entries(schema)) {
    const value = input?.[field];
    for (const rule of fieldRules) {
      const code = rule(value);
      if (code) {
        errors.push({ field, code, message: `${field}: ${code}` });
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

export function assertValid(input, schema) {
  const result = validate(input, schema);
  if (!result.ok) {
    throw new ValidationError('Validation failed', { errors: result.errors });
  }
  return result;
}
