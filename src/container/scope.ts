import { CacheMap, Token } from "../token";
import { Container } from "./container";

export class Scope {
  readonly id?: string;
  private readonly cache: CacheMap;
  private readonly container: Container;

  constructor(container: Container, id?: string) {
    this.id = id;
    this.cache = new Map();
    this.container = container;
  }

  get<T>(token: Token<T>): T {
    const value = this.container.resolve(token, this);
    this.cache.set(token, value);
    return value;
  }

  getCached<T>(token: Token<T>): T | undefined {
    return this.cache.get(token);
  }

  set<T>(token: Token<T>, value: T) {
    this.cache.set(token, value);
  }
}
