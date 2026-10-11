import { describe, it, expect, beforeEach } from "vitest";
import { Container } from "../src/container/container";
import { Database, EnvService } from "./mock";

describe("Async DI", () => {
  let container: Container;

  beforeEach(() => {
    container = new Container();
    container.add(EnvService).self().singleton();
    container
      .add(Database)
      .asyncFactory(async (env: EnvService) => {
        const db = new Database(env.get("DB_URL"));
        await db.connect();
        return db;
      })
      .inject([EnvService])
      .singleton();
  });

  it("should resolve async factory", async () => {
    const db = await container.getAsync(Database);
    expect(db).toBeInstanceOf(Database);
    expect(db.connected).toBe(true);

    await db.disconnect();
    expect(db.connected).toBe(false);
  });

  it("should resolve async dependencies by boostrap", async () => {
    await container.bootstrap();
    const db = await container.getAsync(Database);
    expect(db).toBeInstanceOf(Database);
    expect(db.connected).toBe(true);

    await db.disconnect();
    expect(db.connected).toBe(false);
  });
});
