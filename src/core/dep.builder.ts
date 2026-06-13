import { DepConfig, Token, UseFactory } from "../types";
import { Constructor, Modes } from "../types";
import { Container } from "./container";

export class DepBuilder<T> {
  private readonly config: Partial<DepConfig<T>> = {
    imports: [],
  };

  constructor(
    private readonly container: Container,
    mode: Modes = "singleton",
  ) {
    this.config.mode = mode;
  }

  provide(token: Token<T>): Omit<DepBuilder<T>, "provide"> {
    this.config.provide = token;
    return this;
  }

  import(...deps: Token<unknown>[]): Omit<DepBuilder<T>, "import"> {
    this.config.imports = deps;
    return this;
  }

  toFactory(fn: UseFactory<T>): void {
    this.config.useFactory = fn;
    this.container.add(this.config as DepConfig<T>);
  }

  to(v: T): void;
  to(v: Constructor<T>): void;
  to(v: T | Constructor<T>): void {
    if (typeof v !== "function") {
      this.config.useValue = v;
    } else {
      this.config.useClass = v as Constructor<T>;
    }

    if (this.config.mode === "transient" && this.config.useValue) {
      throw new Error("transient mode cannot be used with useValue provider");
    }

    this.container.add(this.config as DepConfig<T>);
  }

  toSelf(): void {
    if (typeof this.config.provide !== "function") {
      throw new Error("toSelf cannot be used if provide is not a constructor");
    }
    this.config.useClass = this.config.provide;
    this.container.add(this.config as DepConfig<T>);
  }
}
