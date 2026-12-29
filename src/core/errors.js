/**
 * Core Error types and Error Handler.
 * طبق ARCHITECTURE 4.3.2 — لایه Core
 * قانون: هیچ وابستگی به Modules/Plugins ندارد.
 */

export class AppError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

export class ValidationError extends AppError {
  constructor(message, details = {}) {
    super('VALIDATION_ERROR', message, details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AppError {
  constructor(message, details = {}) {
    super('NOT_FOUND', message, details);
    this.name = 'NotFoundError';
  }
}

export class DuplicateError extends AppError {
  constructor(message, details = {}) {
    super('DUPLICATE', message, details);
    this.name = 'DuplicateError';
  }
}

export class ServiceNotFoundError extends AppError {
  constructor(serviceName) {
    super('SERVICE_NOT_FOUND', `Service not registered: ${serviceName}`, { serviceName });
    this.name = 'ServiceNotFoundError';
  }
}

export class DuplicateRegistrationError extends AppError {
  constructor(serviceName) {
    super('DUPLICATE_REGISTRATION', `Service already registered: ${serviceName}`, { serviceName });
    this.name = 'DuplicateRegistrationError';
  }
}

export class ErrorHandler {
  #logger;
  #handlers = new Map();

  constructor(logger) {
    this.#logger = logger;
  }

  register(code, fn) {
    this.#handlers.set(code, fn);
  }

  handle(error) {
    const code = error?.code || 'UNKNOWN_ERROR';
    const safeMessage = this.#sanitize(error?.message || 'Unknown error');

    this.#logger?.error?.('error.handled', {
      code,
      message: safeMessage,
      name: error?.name || 'Error'
    });

    const handler = this.#handlers.get(code);
    if (handler) {
      return handler(error);
    }
    return { handled: false, code, message: safeMessage };
  }

  #sanitize(msg) {
    return String(msg).replace(/\d{10,}/g, '[REDACTED_NUMBER]');
  }
}
