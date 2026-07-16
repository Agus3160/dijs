import { describe, it, expect } from "vitest";
import { Container } from "../src";

class Db {
  initialized = false;

  async initalize() {
    await Promise.resolve();
    this.initialized = true;
  }
}

describe("AsyncFactory provide ", () => {
  it("should await async factories", async () => {
    const c = new Container();
    let resolved = false;

    c.singleton(Db).toAsyncFactory(async () => {
      await Promise.resolve();
      resolved = true;
      return new Db();
    });

    expect(resolved).toBe(false);
    await c.bootstrap();
    expect(resolved).toBe(true);
  });

  it("should initialize the instance by bootstrap", async () => {
    const c = new Container();

    c.singleton(Db).toAsyncFactory(async () => {
      const db = new Db();
      await db.initalize();
      return db;
    });

    await c.bootstrap();

    const db1 = c.get(Db);
    const db2 = c.get(Db);

    expect(db1).toBe(db2);
    expect(db1.initialized).toBe(true);
  });

  it("should initialize async singleton only once", async () => {
    const c = new Container();
    let calls = 0;

    c.singleton(Db).toAsyncFactory(async () => {
      calls++;
      await Promise.resolve();
      return new Db();
    });

    await Promise.all([c.bootstrap(), c.bootstrap()]);
    expect(calls).toBe(1);
  });
});
