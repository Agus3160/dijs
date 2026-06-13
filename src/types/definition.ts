export type Constructor<T> = new (...args: any[]) => T;

export type Modes = "singleton" | "transient";

export type TokenMetadata = Record<number, Token<unknown>>;

export type Token<T> = symbol | string | Constructor<T>;

export type UseFactory<T> = (...dependencies: any[]) => T;

export type DepConfig<T> = {
  mode: Modes;
  provide: Token<T>;
  imports: Token<any>[];
  useClass?: Constructor<T>;
  useValue?: T;
  instance?: T;
  useFactory?: UseFactory<T>;
};
