import { AnyToken, AsyncFactoryFn, FactoryFn, Metadata, Token } from "../token";
import { ClassConstructor } from "../types";

export class MetadataBuilder<T> {
  private metadata: Partial<Metadata<T>> = {
    resolved: false,
    scope: "transient",
  };

  constructor(
    private readonly token: Token<T>,
    private readonly loader?: (metadata: Metadata<T>) => void,
  ) {}

  value(value: T) {
    this.metadata.provider = { mode: "value", value, resolved: true };
    return this;
  }

  factory(fn: FactoryFn<T, any[]>) {
    this.metadata.provider = {
      mode: "factory",
      factory: fn,
      imports: [],
      resolved: true,
    };
    return this;
  }

  asyncFactory(fn: AsyncFactoryFn<T, any[]>) {
    this.metadata.provider = {
      mode: "async.factory",
      factory: fn,
      imports: [],
      resolved: true,
    };
    return this;
  }

  inject(tokens: AnyToken[]) {
    if (
      this.metadata.provider?.mode === "class" ||
      this.metadata.provider?.mode === "factory" ||
      this.metadata.provider?.mode === "async.factory"
    ) {
      this.metadata.provider.imports = tokens;
    }
    return this;
  }

  self() {
    if (typeof this.token !== "function")
      throw new Error(
        "withSelf() can only be used with tokens of type 'ClassConstructor'",
      );
    this.metadata.provider = {
      target: this.token,
      imports: [],
      resolved: true,
      mode: "class",
    };
    return this;
  }

  type(target: ClassConstructor<T>) {
    this.metadata.provider = {
      resolved: true,
      imports: [],
      mode: "class",
      target,
    };
    return this;
  }

  scoped() {
    this.metadata.scope = "scoped";
    this.loader?.(this.metadata as Metadata<T>);
  }

  singleton() {
    this.metadata.scope = "singleton";
    this.loader?.(this.metadata as Metadata<T>);
  }

  transient() {
    this.metadata.scope = "transient";
    this.loader?.(this.metadata as Metadata<T>);
  }
}
