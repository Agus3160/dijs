import { Entry, Token } from "../types";
import { EntryBuilder } from "./entry.builder";
import { Scope } from "./scope";

export class Container {
  private readonly resolving = new Set<Token<unknown>>();
  private readonly singletons = new Map<Token<unknown>, unknown>();
  private readonly entries = new Map<Token<unknown>, Entry<unknown>>();

  createScope(id?: string) {
    return new Scope(this, id);
  }

  singleton<T>(provide: Token<T>) {
    return new EntryBuilder<T>(this, "singleton").provide(provide);
  }

  transient<T>(provide: Token<T>) {
    return new EntryBuilder<T>(this, "transient").provide(provide);
  }

  scoped<T>(provide: Token<T>) {
    return new EntryBuilder<T>(this, "scoped").provide(provide);
  }

  add<T>(dc: Entry<T>) {
    this.entries.set(dc.provide, dc);
  }

  get<T>(key: Token<T>, scope?: Scope): T {
    const entry = this.entries.get(key);
    if (!entry) throw new Error("No provider");

    if (entry.lifetime === "singleton") {
      if (this.singletons.has(key)) return this.singletons.get(key) as T;
      const instance = this.create(entry, scope);
      this.singletons.set(key, instance);
      return instance as T;
    }

    if (entry.lifetime === "scoped" && scope) {
      if (scope.cache.has(key)) return scope.cache.get(key) as T;
      const instance = this.create(entry, scope);
      scope.cache.set(key, instance);
      return instance as T;
    }

    return this.create(entry, scope) as T;
  }

  private create<T>(entry: Entry<T>, scope?: Scope) {
    let deps: unknown[] = entry.imports.map((d) => this.get(d, scope));

    if (entry.useValue) return entry.useValue;
    if (entry.useFactory) return entry.useFactory(...deps);
    if (entry.useClass) return new entry.useClass(...deps);

    throw new Error("Cannot create provider");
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

  private check(key: Token<any>) {
    const arr = Array.from(this.resolving.values());
    arr.push(arr[0]!);
    if (this.resolving.has(key)) {
      throw new Error(
        `Circular dependency: ${arr.map((k) => this.strKey(k)).join(" => ")}`,
      );
    }
    this.resolving.add(key);
  }
}
