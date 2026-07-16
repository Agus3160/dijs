export type Constructor<T> = new (...args: any[]) => T;

export type Lifetime = "singleton" | "transient" | "scoped";

export type TokenMetadata = Record<number, Token<unknown>>;

export type Token<T> = symbol | string | Constructor<T>;

export type UseFactory<T> = (...dependencies: any[]) => T;

export type UseAsyncFactory<T> = (...dependencies: any[]) => Promise<T>;

export type Entry<T> = {
  lifetime: Lifetime;
  provide: Token<T>;
  imports: Token<any>[];
  useClass?: Constructor<T>;
  useValue?: T;
  instance?: T;
  useFactory?: UseFactory<T>;
  useAsyncFactory?: UseAsyncFactory<T>;
};
