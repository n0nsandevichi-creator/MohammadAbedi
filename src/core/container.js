/**
 * DI Container — Core
 * قانون پذیرش فاز ۲:
 *  - سرویس ناشناخته => ServiceNotFoundError
 *  - ثبت تکراری => DuplicateRegistrationError
 */

import { ServiceNotFoundError, DuplicateRegistrationError } from './errors.js';

export class Container {
  #factories = new Map();
  #singletons = new Map();
  #instances = new Map();

  register(name, factory, opts = {}) {
    if (typeof name !== 'string' || !name) {
      throw new TypeError('Container.register: name must be non-empty string');
    }
    if (typeof factory !== 'function') {
      throw new TypeError('Container.register: factory must be function');
    }
    if (this.#factories.has(name) || this.#instances.has(name)) {
      throw new DuplicateRegistrationError(name);
    }
    this.#factories.set(name, factory);
    if (opts.singleton !== false) {
      this.#singletons.set(name, true);
    }
  }

  has(name) {
    return this.#factories.has(name) || this.#instances.has(name);
  }

  resolve(name) {
    if (this.#instances.has(name)) {
      return this.#instances.get(name);
    }
    if (!this.#factories.has(name)) {
      throw new ServiceNotFoundError(name);
    }

    const factory = this.#factories.get(name);
    const instance = factory(this);

    if (this.#singletons.get(name)) {
      this.#instances.set(name, instance);
    }
    return instance;
  }

  reset() {
    this.#factories.clear();
    this.#singletons.clear();
    this.#instances.clear();
  }
}
