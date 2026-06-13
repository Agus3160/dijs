import { describe, it, expect } from "vitest";
import { Container } from "../src";

class EnvService {
  get() {
    return "postgres";
  }
}

class Db {
  constructor(readonly dbUrl: string) {}
}

describe("Factory provider", () => {
  it("should gen a singleton instance by factory", () => {
    const c = new Container();

    c.singleton(EnvService).toSelf();

    c.singleton(Db)
      .import(EnvService)
      .toFactory((env: EnvService) => new Db(env.get()));

    const db1 = c.get(Db);
    const db2 = c.get(Db);

    expect(db1).toBe(db2);
    expect(db1.dbUrl).toBe("postgres");
  });

  it("should gen a transient instance by factory", () => {
    const c = new Container();

    c.singleton(EnvService).toSelf();

    c.transient(Db)
      .import(EnvService)
      .toFactory((env: EnvService) => new Db(env.get()));

    const db1 = c.get(Db);
    const db2 = c.get(Db);

    expect(db1).not.toBe(db2);
    expect(db1.dbUrl).toBe("postgres");
  });
});
