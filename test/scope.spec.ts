import { describe, it, expect } from "vitest";
import { Container } from "../src";

class A {}

class B {}

class C {
  constructor(readonly b: B) {}
}

describe("Scope", () => {
  it("should not be equal instances from different scopes", () => {
    const c = new Container();
    c.scoped(A).toSelf();

    const s1 = c.createScope();
    const s2 = c.createScope();

    const a1 = s1.get(A);
    const a2 = s2.get(A);

    expect(a1).not.toBe(a2);
  });
});
