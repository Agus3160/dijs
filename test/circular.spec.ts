import { describe, it, expect } from "vitest";
import { Container } from "../src";
import { Inject, Injectable } from "../src/decorator";

const AToken = Symbol("A");
const BToken = Symbol("B");

@Injectable()
class A {
  constructor(@Inject(BToken) public b: unknown) {}
}

@Injectable()
class B {
  constructor(@Inject(AToken) public a: unknown) {}
}

describe("DI Container - circular deps", () => {
  it("should throw or crash on circular dependency", () => {
    const container = new Container();

    container.singleton(AToken).to(A);
    container.singleton(BToken).to(B);

    expect(() => container.get(AToken)).toThrow();
  });
});
