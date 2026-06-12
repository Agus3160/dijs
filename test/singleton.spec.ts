import { test, describe, expect } from "vitest";
import { Container, Inject, Injectable } from "../src";

const HASH = "HASH";
type HashConfigType = {
  salt: number;
};

@Injectable()
class UserService {
  get() {
    return "user";
  }
}

@Injectable()
class UserController {
  constructor(readonly userS: UserService) {}
  get() {
    return this.userS.get();
  }
}

@Injectable()
class UserCreateCase {
  constructor(
    readonly uS: UserService,
    @Inject(HASH) readonly config: HashConfigType,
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
    c.singleton(UserController).toSelf();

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

  test("should throw if dependency is not registered", () => {
    const c = new Container();
    c.singleton(UserController).toSelf();
    expect(() => c.get(UserController)).toThrow();
  });

  test("should throw for unknown token", () => {
    const c = new Container();
    expect(() => c.get("UNKNOWN")).toThrow();
  });

  test("should resolve composition dependencies", () => {
    const c = new Container();

    c.singleton(UserService).toSelf();
    c.singleton(UserCreateCase).toSelf();
    c.singleton(HASH).to({ salt: 10 });

    const ucc = c.get(UserCreateCase);
    const us = c.get(UserService);
    const h = c.get(HASH);

    expect(ucc.uS).toBe(us);
    expect(ucc.config).toBe(h);
  });
});
