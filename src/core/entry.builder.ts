import { Entry, Token, UseAsyncFactory, UseFactory } from "../types";
import { Constructor, Lifetime } from "../types";
import { Container } from "./container";

export class EntryBuilder<T> {
  private readonly config: Partial<Entry<T>> = {
    imports: [],
  };

  constructor(
    private readonly container: Container,
    mode: Lifetime = "singleton",
  ) {
    this.config.lifetime = mode;
  }

  provide(token: Token<T>): Omit<EntryBuilder<T>, "provide"> {
    this.config.provide = token;
    return this;
  }

  import(...deps: Token<unknown>[]): Omit<EntryBuilder<T>, "import"> {
    this.config.imports = deps;
    return this;
  }

  toFactory(fn: UseFactory<T>): void {
    this.config.useFactory = fn;
    this.container.add(this.config as Entry<T>);
  }

  toAsyncFactory(fn: UseAsyncFactory<T>): void {
    this.config.useAsyncFactory = fn;
    this.container.add(this.config as Entry<T>);
  }

  to(v: T): void;
  to(v: Constructor<T>): void;
  to(v: T | Constructor<T>): void {
    if (typeof v !== "function") {
      this.config.useValue = v;
    } else {
      this.config.useClass = v as Constructor<T>;
    }

    if (this.config.lifetime === "transient" && this.config.useValue) {
      throw new Error(
        "transient lifetime cannot be used with useValue provider strategy.",
      );
    }

    this.container.add(this.config as Entry<T>);
  }

  none(): void {
    this.container.add(this.config as Entry<T>);
  }

  toSelf(): void {
    if (typeof this.config.provide !== "function") {
      throw new Error(
        "toSelf cannot be used if token is not a class constructor.",
      );
    }
    this.config.useClass = this.config.provide;
    this.container.add(this.config as Entry<T>);
  }
}
