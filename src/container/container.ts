import {
  Token,
  CacheMap,
  MetadataMap,
  Metadata,
  AnyToken,
  AnyMetadata,
} from "../token";
import { MetadataBuilder } from "./metadata.builder";
import { Scope } from "./scope";

export class Container {
  private readonly cache: CacheMap = new Map();
  private readonly metadata: MetadataMap = new Map();

  /**
   * Bootstrap the container by resolving all async factories for singleton tokens
   */
  async bootstrap() {
    this.check();
    await Promise.all(
      Array.from(this.metadata.entries()).map(([token, meta]) => {
        if (
          meta.scope === "singleton" &&
          meta.provider.mode === "async.factory"
        )
          return this.resolveAsync(token);
      }),
    );
  }

  add<T>(token: Token<T>) {
    return new MetadataBuilder(token, (m) => {
      if (m.provider.mode === "value") this.cache.set(token, m.provider.value);
      this.metadata.set(token, m);
    });
  }

  scope(id?: string) {
    return new Scope(this, id);
  }

  meta<T>(token: Token<T>): Metadata<T> | undefined {
    return this.metadata.get(token);
  }

  get<T>(token: Token<T>): T {
    return this.resolve(token);
  }

  async getAsync<T>(token: Token<T>): Promise<T> {
    return this.resolveAsync(token);
  }

  check() {
    Array.from(this.metadata.keys()).forEach((t) => this.verify(t, new Set()));
  }

  async resolveAsync<T>(token: Token<T>): Promise<T> {
    if (this.cache.has(token)) return this.cache.get(token)!;

    const meta = this.getMetadata(token);
    if (meta.pending) return meta.pending;

    const pending = this.createAsync(token, meta);
    meta.pending = pending;

    try {
      return (await pending) as T;
    } finally {
      meta.pending = undefined;
    }
  }

  resolve<T>(token: Token<T>, scope?: Scope): T {
    const meta = this.getMetadata(token);
    if (this.cache.has(token)) return this.cache.get(token)!;

    if (meta.scope === "scoped" && !scope)
      throw new Error(
        `No scope provided for scoped token ${this.toStrKey(token)}`,
      );

    return this.create(token, meta, this.shouldCache(meta), scope);
  }

  create<T>(
    token: Token<T>,
    meta: Metadata<T>,
    cache = true,
    scope?: Scope,
  ): T {
    let value: T;

    if (scope) {
      const cached = scope.getCached(token);
      if (cached) return cached;
    }

    switch (meta.provider.mode) {
      case "value": {
        value = meta.provider.value;
        break;
      }

      case "class": {
        const imports = meta.provider.imports.map((t) =>
          this.resolve(t, scope),
        );
        value = new meta.provider.target(...imports);
        break;
      }

      case "factory": {
        const imports = meta.provider.imports.map((t) =>
          this.resolve(t, scope),
        );
        value = meta.provider.factory(...imports);
        break;
      }

      case "async.factory": {
        throw new Error(
          `The provider for '${this.toStrKey(token)}' is async. It can not be resolved synchronously.`,
        );
      }
    }

    if (cache) this.cache.set(token, value);
    return value;
  }

  private async createAsync<T>(
    token: Token<T>,
    meta: Metadata<T>,
    cache = true,
  ): Promise<T> {
    let value: T;

    switch (meta.provider.mode) {
      case "value": {
        value = meta.provider.value;
        break;
      }

      case "class": {
        const imports = await Promise.all(
          meta.provider.imports.map((t) => this.resolveAsync(t)),
        );
        value = new meta.provider.target(...imports);
        break;
      }

      case "factory": {
        const imports = await Promise.all(
          meta.provider.imports.map((t) => this.resolveAsync(t)),
        );
        value = meta.provider.factory(...imports);
        break;
      }

      case "async.factory": {
        const imports = await Promise.all(
          meta.provider.imports.map((t) => this.resolveAsync(t)),
        );
        value = await meta.provider.factory(...imports);
        break;
      }
    }

    if (cache) this.cache.set(token, value);
    return value;
  }

  private shouldCache(meta: AnyMetadata) {
    return meta.scope === "singleton";
  }

  private toStrKey(token: AnyToken) {
    if (typeof token === "string") return token;
    if (typeof token === "symbol") return token.toString();
    if (typeof token === "function") return token.name;
    return String(token);
  }

  private getMetadata<T>(token: Token<T>): Metadata<T> {
    const metadata = this.metadata.get(token);
    if (!metadata)
      throw new Error(`No metadata found for token ${this.toStrKey(token)}`);
    return metadata;
  }

  private verify(token: AnyToken, path: Set<AnyToken> = new Set()) {
    if (path.has(token)) {
      const cycle = [...path, token].map((t) => this.toStrKey(t));
      throw new Error(`Circular dependency detected: ${cycle.join(" -> ")}`);
    }

    const meta = this.getMetadata(token);
    path.add(token);

    try {
      if (
        meta.provider.mode === "class" ||
        meta.provider.mode === "factory" ||
        meta.provider.mode === "async.factory"
      ) {
        for (const targets of meta.provider.imports) this.verify(targets, path);
      }
    } finally {
      path.delete(token);
    }
  }
}
