import { Token } from "../types";
import * as crypto from "crypto";
import { Container } from "./container";

export class Scope {
  readonly id;
  readonly cache = new Map<Token<unknown>, unknown>();

  constructor(
    private readonly container: Container,
    id: string = crypto.randomUUID(),
  ) {
    this.id = id;
  }

  get<T>(key: Token<T>): T {
    return this.container.get(key, this);
  }

  set<T>(key: Token<T>, value: T) {
    this.cache.set(key, value);
  }
}
