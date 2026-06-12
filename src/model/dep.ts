import { Constructor, Modes } from "../types";

export type Token<T> = symbol | string | Constructor<T>;

export type DepConfig<T> = {
  mode: Modes;
  provide: Token<T>;
  imports: Token<any>[];
  useClass?: Constructor<T>;
  useValue?: T;
  instance?: T;
};
