import { Token } from "../model";

export type Constructor<T> = new (...args: any[]) => T;

export type Modes = "singleton" | "transient";

export type TokenMetadata = Record<number, Token<unknown>>;
