/**
 * Logger با redaction داده حساس.
 * قانون پذیرش فاز ۲: Logger نباید داده حساس ثبت کند.
 */

const SENSITIVE_KEYS = new Set([
  'password', 'passwd', 'secret', 'token', 'apiKey', 'api_key',
  'authorization', 'auth', 'cookie', 'session', 'phone', 'mobile',
  'nationalId', 'national_id', 'cardNumber', 'card_number', 'iban'
]);

const SENSITIVE_PATTERNS = [
  /\b\d{10,}\b/g,
  /Bearer\s+[A-Za-z0-9._-]+/gi,
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
];

export function redact(value, depth = 0) {
  if (depth > 5) {
    return '[MAX_DEPTH]';
  }
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'string') {
    let out = value;
    for (const p of SENSITIVE_PATTERNS) {
      out = out.replace(p, '[REDACTED]');
    }
    return out;
  }
  if (typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((v) => redact(v, depth + 1));
  }

  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (SENSITIVE_KEYS.has(k)) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = redact(v, depth + 1);
    }
  }
  return out;
}

export class Logger {
  #sink;
  #level;
  #context;

  constructor({ sink = console, level = 'info', context = {} } = {}) {
    this.#sink = sink;
    this.#level = level;
    this.#context = context;
  }

  child(extraContext) {
    return new Logger({
      sink: this.#sink,
      level: this.#level,
      context: { ...this.#context, ...extraContext }
    });
  }

  #emit(level, event, data) {
    const safe = redact({ ...this.#context, ...(data || {}) });
    const line = { ts: new Date().toISOString(), level, event, ...safe };
    const fn = this.#sink?.[level] || this.#sink?.log;
    if (typeof fn === 'function') {
      fn.call(this.#sink, line);
    }
  }

  debug(event, data) {
    this.#emit('debug', event, data);
  }

  info(event, data) {
    this.#emit('info', event, data);
  }

  warn(event, data) {
    this.#emit('warn', event, data);
  }

  error(event, data) {
    this.#emit('error', event, data);
  }
}
