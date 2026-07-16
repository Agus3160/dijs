import { Entry, Token } from "../types";
import { EntryBuilder } from "./entry.builder";
import { Scope } from "./scope";

export class Container {
  // Flags
  private isValidated = false;
  private bootstrapped = false;

  // Promises
  private bootstrapPromise: Promise<void> | null = null;

  // Collections
  private readonly singletons = new Map<Token<unknown>, unknown>();
  private readonly entries = new Map<Token<unknown>, Entry<unknown>>();

  async bootstrap() {
    if (this.bootstrapped) return;
    if (this.bootstrapPromise) return this.bootstrapPromise;
    this.bootstrapPromise = this.initialize();
    await this.bootstrapPromise;
    this.bootstrapped = true;
  }

  createScope(id?: string) {
    return new Scope(this, id);
  }

  singleton<T>(token: Token<T>) {
    return new EntryBuilder<T>(this, "singleton").provide(token);
  }

  transient<T>(token: Token<T>) {
    return new EntryBuilder<T>(this, "transient").provide(token);
  }

  scoped<T>(token: Token<T>) {
    return new EntryBuilder<T>(this, "scoped").provide(token);
  }

  add<T>(entry: Entry<T>) {
    this.entries.set(entry.provide, entry);
  }

  get<T>(key: Token<T>, scope?: Scope): T {
    const entry = this.entries.get(key);
    if (!entry) throw new Error(`'${this.strKey(key)}' is not registered.`);

    if (!this.isValidated) {
      const visiting = new Set<Token<unknown>>();
      const checked = new Set<Token<unknown>>();
      this.detectCycle(key, [], visiting, checked);
      this.isValidated = true;
    }

    if (entry.lifetime === "singleton") {
      if (this.singletons.has(key)) return this.singletons.get(key) as T;
      const instance = this.create(entry, scope);
      this.singletons.set(key, instance);
      return instance as T;
    }

    if (entry.lifetime === "transient") {
      return this.create(entry, scope) as T;
    }

    if (!scope) {
      throw new Error(
        `'${this.strKey(entry.provide)}' requires a scope to be resolved.`,
      );
    }

    if (scope.cache.has(key)) return scope.cache.get(key) as T;
    const instance = this.create(entry, scope);
    scope.cache.set(key, instance);
    return instance as T;
  }

  private create<T>(entry: Entry<T>, scope?: Scope) {
    let deps: unknown[] = entry.imports.map((d) => this.get(d, scope));

    if (entry.useValue !== undefined) return entry.useValue;
    if (entry.useFactory !== undefined) return entry.useFactory(...deps);
    if (entry.useClass !== undefined) return new entry.useClass(...deps);

    throw new Error(
      `There is no provider strategy for '${this.strKey(entry.provide)}'.`,
    );
  }

  private async initialize() {
    for (const [token, entry] of this.entries) {
      if (
        entry.lifetime === "singleton" &&
        entry.useAsyncFactory !== undefined
      ) {
        const instance = await this.createAsync(entry);
        this.singletons.set(token, instance);
      }
    }
  }

  private async createAsync<T>(entry: Entry<T>): Promise<T> {
    const deps = await Promise.all(
      entry.imports.map((dep) => this.getAsync(dep)),
    );

    if (entry.useAsyncFactory) return entry.useAsyncFactory(...deps);
    if (entry.useFactory) return entry.useFactory(...deps);
    if (entry.useClass) return new entry.useClass(...deps);
    if (entry.useValue !== undefined) return entry.useValue;

    throw new Error(
      `There is no provider strategy for '${this.strKey(entry.provide)}'.`,
    );
  }

  private async getAsync<T>(key: Token<T>): Promise<T> {
    const entry = this.entries.get(key);
    if (!entry) throw new Error(`No provider ${this.strKey(key)}`);

    if (entry.lifetime === "singleton") {
      if (this.singletons.has(key)) return this.singletons.get(key) as T;
      const instance = await this.createAsync(entry);
      this.singletons.set(key, instance);
      return instance as T;
    }

    return this.createAsync(entry) as T;
  }

  private strKey(key: Token<any>): string {
    if (typeof key === "string") {
      return key;
    } else if (typeof key === "symbol") {
      return key.description ?? key.toString();
    } else if (typeof key === "function") {
      return key.name;
    } else {
      return JSON.stringify(key, null, 2);
    }
  }

  private detectCycle(
    key: Token<unknown>,
    path: Token<unknown>[] = [],
    visiting: Set<Token<unknown>>,
    checked: Set<Token<unknown>>,
  ): void {
    if (checked.has(key)) return;

    if (visiting.has(key)) {
      const cIndex = path.indexOf(key);
      const cyclePath = [...path.slice(cIndex), key];

      throw new Error(
        `Circular dependency: ${cyclePath.map((k) => this.strKey(k)).join(" => ")}`,
      );
    }

    visiting.add(key);
    path.push(key);

    const deps = this.entries.get(key)?.imports ?? [];

    for (const dep of deps) {
      this.detectCycle(dep, path, visiting, checked);
    }

    path.pop();
    visiting.delete(key);
    checked.add(key);
  }
}
