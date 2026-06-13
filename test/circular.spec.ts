import { describe, it, expect } from "vitest";
import { Container } from "../src";

const AToken = Symbol("A");
const BToken = Symbol("B");

class A {
  constructor(public b: unknown) {}
}

class B {
  constructor(public a: unknown) {}
}

describe("DI Container - circular deps", () => {
  it("should throw or crash on circular dependency", () => {
    const container = new Container();

    container.singleton(AToken).import(BToken).to(A);
    container.singleton(BToken).import(AToken).to(B);

    expect(() => container.get(AToken)).toThrow();
  });
});
