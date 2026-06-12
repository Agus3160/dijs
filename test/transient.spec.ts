import { test, describe, expect } from "vitest";
import { Container, Inject, Injectable } from "../src";

@Injectable()
class UserService {
  get() {
    return "user";
  }
}

describe("Transient", () => {
  test("should resolve simple transient toSelf", () => {
    const c = new Container();
    c.transient(UserService).toSelf();

    const uS1 = c.get(UserService);
    const uS2 = c.get(UserService);

    expect(uS1).toBeInstanceOf(UserService);
    expect(uS2).toBeInstanceOf(UserService);

    expect(uS1).not.toBe(uS2);
  });

  test("should throw on transient with to(Value)", () => {
    const c = new Container();
    expect(() => c.transient("US").to(new UserService())).toThrow();
  });
});
