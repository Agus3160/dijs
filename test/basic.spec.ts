import { describe, it, expect } from "vitest";
import { Container } from "../src/container/container";

class UserService {
  findOne() {
    return 1;
  }
}

class UserController {
  constructor(private readonly service: UserService) {}
  findOne() {
    return this.service.findOne() + 1;
  }
}

describe("DI", () => {
  describe("Singleton", () => {
    const container = new Container();

    it("should work for plain values", () => {
      const corsConfig = { origin: "*" };
      container.add("CORS").value(corsConfig).singleton();

      const v0 = container.get("CORS");
      const v1 = container.get("CORS");

      expect(v0).toEqual(corsConfig);
      expect(v1).toEqual(v0);
    });

    it("should work for classes", () => {
      container.add(UserService).self().singleton();

      container
        .add(UserController)
        .self()
        .inject([UserService])
        .singleton();

      const v0 = container.get(UserController);
      const v1 = container.get(UserController);
      const s0 = container.get(UserService);

      expect(v0).toEqual(v1);

      expect(v0.findOne()).toEqual(2);
      expect(s0.findOne()).toEqual(1);
    });

    it("should work for factory", () => {
      container
        .add<number>("count")
        .factory((us: UserService) => us.findOne() + 1)
        .inject([UserService])
        .singleton();

      const c0 = container.get<number>("count");
      const c1 = container.get<number>("count");

      expect(c0).toEqual(2);
      expect(c1).toEqual(c0);
    });
  });

  describe("Transient", () => {
    const container = new Container();

    it("should work for factory", () => {
      container.add(UserService).self().transient();

      container
        .add<number>("count")
        .factory((us: UserService) => us.findOne() + 1)
        .inject([UserService])
        .transient();

      const c0 = container.get<number>("count");
      expect(c0).toEqual(2);
    });

    it("should work for classes", () => {
      container
        .add(UserController)
        .self()
        .inject([UserService])
        .transient();

      const v0 = container.get(UserController);
      const v1 = container.get(UserController);
      const s0 = container.get(UserService);

      expect(v0).not.toBe(v1);

      expect(v0.findOne()).toEqual(2);
      expect(s0.findOne()).toEqual(1);
    });

    it("should work for plain values", () => {
      const corsConfig = { origin: "*" };
      container.add("CORS").value(corsConfig).transient();

      const v0 = container.get("CORS");
      const v1 = container.get("CORS");

      expect(v0).toBe(v1);
      expect(v0).toEqual(corsConfig);
    });
  });
});
