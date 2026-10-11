import { describe, it, expect } from "vitest";
import { Container } from "../src";
import { toMB } from "./mock";

class Config {
  readonly value = 42;
}

class Repository {
  constructor(readonly config: Config) {}
}

class Service {
  constructor(readonly repository: Repository) {}
}

describe("Container memory", () => {
  it("measures memory after resolving dependencies", () => {
    const container = new Container();

    container.add(Config).self().singleton();
    container.add(Repository).self().inject([Config]).transient();
    container.add(Service).self().inject([Repository]).transient();

    container.check();

    for (let i = 0; i < 10_000; i++) container.get(Config);

    const before = process.memoryUsage();
    for (let i = 0; i < 100_000; i++) container.get(Service);
    const after = process.memoryUsage();

    const result = {
      heapUsedBeforeMB: toMB(before.heapUsed),
      heapUsedAfterMB: toMB(after.heapUsed),
      heapUsedDeltaMB: toMB(after.heapUsed - before.heapUsed),
      rssBeforeMB: toMB(before.rss),
      rssAfterMB: toMB(after.rss),
      rssDeltaMB: toMB(after.rss - before.rss),
    };

    console.log(result);
    expect(after.heapUsed).toBeGreaterThan(0);
  });
});
