import { describe, it, expect } from "vitest";
import { Request } from "./mock";
import { Container } from "../src/container/container";

describe("Scoped", () => {
  it("should generate a scoped dependency", () => {
    const container = new Container();
    container.add(Request).self().scoped();

    const s = container.scope("scope-0");
    
    const r0 = s.get(Request);
    const r1 = s.get(Request);

    expect(r0).toBeDefined();
    expect(r1).toBeDefined();
    expect(r0).toBeInstanceOf(Request);
    expect(r1).toBeInstanceOf(Request);
    expect(r0).toBe(r1);
  });

  it("should generate different instances from different scopes", () => {
    const container = new Container();
    container.add(Request).self().scoped();

    const s0 = container.scope("scope-0");
    const s1 = container.scope("scope-1");

    const r0 = s0.get(Request);
    const r1 = s1.get(Request);

    expect(r0).toBeDefined();
    expect(r1).toBeDefined();
    expect(r0).not.toBe(r1);
  });
});
