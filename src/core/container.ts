import { Constructor, TokenMetadata } from "../types";
import { DepConfig, Token } from "../model";
import { DepBuilder } from "./dep.builder";
import { MK } from "../decorator";

export class Container {
  private readonly resolving = new Set<Token<any>>();
  private readonly dependencies = new Map<Token<any>, DepConfig<any>>();

  get<T>(key: Token<T>): T {
    this.check(key);

    const dc = this.dependencies.get(key);
    if (!dc) throw new Error("There is no provider");

    let instance: T;
    switch (dc.mode) {
      case "singleton":
        instance = this.rSingleton(dc);
        break;
      case "transient":
        instance = this.rTransient(dc);
        break;
    }

    this.resolving.delete(key);

    return instance;
  }

  singleton<T>(provide: Token<T>) {
    return new DepBuilder<T>(this, "singleton").provide(provide);
  }

  transient<T>(provide: Token<T>) {
    return new DepBuilder<T>(this, "transient").provide(provide);
  }

  add<T>(dc: DepConfig<T>) {
    this.dependencies.set(dc.provide, dc);
  }

  private rSingleton<T>(dc: DepConfig<T>) {
    if (dc.instance !== undefined) return dc.instance;

    let instance: T | null = null;
    const imports = this.import(dc);

    if (dc.useClass) instance = new dc.useClass(...imports);
    if (dc.useValue) instance = dc.useValue;
    if (!instance) throw new Error("There is no handler for the provider");

    dc.instance = instance;
    return instance;
  }

  private rTransient<T>(dc: DepConfig<T>) {
    const imports = this.import(dc);
    if (dc.useClass) return new dc.useClass(...imports);
    if (dc.useValue) return dc.useValue;
    throw new Error("There is no handler for the provider");
  }

  private import(dc: DepConfig<any>) {
    const Target = dc.useClass;
    if (!Target) return [];

    const tokens: TokenMetadata =
      Reflect.getOwnMetadata(MK.DIInject, Target) ?? {};

    const dependencies: Constructor<unknown>[] =
      Reflect.getMetadata(MK.ConstructType, Target) ?? [];

    return dependencies.map((d, i) => {
      const token = tokens[i] ?? d;
      return this.get(token);
    });
  }

  private keyToString(key: Token<any>): string {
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
        `Circular dependency: ${arr
          .map((k) => this.keyToString(k))
          .join(" => ")}`,
      );
    }

    this.resolving.add(key);
  }
}
