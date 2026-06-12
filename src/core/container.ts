import { Constructor, TokenMetadata } from "../types";
import { DepConfig, Token } from "../model";
import { DepBuilder } from "./dep.builder";
import { MK } from "../decorator";

export class Container {
  private readonly dependencies = new Map<Token<any>, DepConfig<any>>();

  get<T>(key: Token<T>): T {
    const dc = this.dependencies.get(key);
    if (!dc) throw new Error("There is no provider");

    if (dc.mode === "singleton") {
      if (dc.instance !== undefined) return dc.instance;
      const imports = this.getDependencies(dc);
      let instance: T | null = null;
      if (dc.useClass) instance = new dc.useClass(...imports);
      if (dc.useValue) instance = dc.useValue;
      if (!instance) throw new Error("There is no handler for the provider");
      dc.instance = instance;
      return instance;
    } else {
      throw new Error("There is no such mode");
    }
  }

  singleton<T>(provide: Token<T>) {
    return new DepBuilder<T>(this, "singleton").provide(provide);
  }

  add<T>(dc: DepConfig<T>) {
    this.dependencies.set(dc.provide, dc);
  }

  private getDependencies(dc: DepConfig<any>) {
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
}
