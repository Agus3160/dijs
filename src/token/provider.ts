import { ClassConstructor } from "../types";
import { AnyToken } from "./token";

export type ValueProvider<T> = {
  readonly __out?: T;
  mode: "value";
  value: T;
  resolved: boolean;
};

export type ClassProvider<T> = {
  mode: "class";
  imports: AnyToken[];
  target: ClassConstructor<T>;
  resolved: boolean;
};

export type FactoryFn<T, A extends any[]> = (...args: A) => T;
export type FactoryProvider<T, A extends any[]> = {
  mode: "factory";
  imports: AnyToken[];
  factory: FactoryFn<T, A>;
  resolved: boolean;
};

export type AsyncFactoryFn<T, A extends any[]> = (...args: A) => Promise<T>;
export type AsyncFactoryProvider<T, A extends any[]> = {
  mode: "async.factory";
  imports: AnyToken[];
  factory: AsyncFactoryFn<T, A>;
  resolved: boolean;
};

export type Provider<T, A extends any[] = any[]> =
  | ValueProvider<T>
  | ClassProvider<T>
  | FactoryProvider<T, A>
  | AsyncFactoryProvider<T, A>;

export type AnyProvider = Provider<any, any>;
