import { test, describe, expect } from "vitest";
import { Container } from "../src";

const HASH = "HASH";
type HashConfigType = {
  salt: number;
};

class UserService {
  get() {
    return "user";
  }
}

class UserController {
  constructor(readonly userS: UserService) {}
  get() {
    return this.userS.get();
  }
}

class UserCreateCase {
  constructor(
    readonly uS: UserService,
    readonly config: HashConfigType,
  ) {}
}

describe("Singleton", () => {
  test("should resolve simple singleton toSelf", () => {
    const c = new Container();
    c.singleton(UserService).toSelf();

    const uS = c.get(UserService);

    expect(uS).toBeInstanceOf(UserService);
    expect(uS.get()).toBe("user");
  });

  test("should be the same instance", () => {
    const c = new Container();
    c.singleton(UserService).toSelf();

    const uS1 = c.get(UserService);
    const uS2 = c.get(UserService);

    expect(uS2).toBe(uS1);
  });

  test("shoudl resolve nested singleton toSelf", () => {
    const c = new Container();

    c.singleton(UserService).toSelf();
    c.singleton(UserController).import(UserService).toSelf();

    const uS = c.get(UserService);
    const uC = c.get(UserController);

    expect(uS.get()).toBe("user");
    expect(uC.get()).toBe("user");
    expect(uC.userS).toBe(uS); // Verify singleton
  });

  test("should resolve singleton to(Value)", () => {
    const c = new Container();
    c.singleton<HashConfigType>(HASH).to({ salt: 10 });
    const h = c.get<HashConfigType>(HASH);
    expect(h).toStrictEqual({ salt: 10 });
  });

  test("should throw for unknown token", () => {
    const c = new Container();
    expect(() => c.get("UNKNOWN")).toThrow();
  });

  test("should resolve composition dependencies", () => {
    const c = new Container();

    c.singleton(HASH).to({ salt: 10 });
    c.singleton(UserService).toSelf();
    c.singleton(UserCreateCase).import(UserService, HASH).toSelf();

    const ucc = c.get(UserCreateCase);
    const us = c.get(UserService);
    const h = c.get(HASH);

    expect(ucc.uS).toBe(us);
    expect(ucc.config).toBe(h);
  });
});
