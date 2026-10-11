import { beforeEach, describe, expect, it } from "vitest";
import { Container } from "../src/";
import {
  AppConfig,
  Logger,
  DatabaseClient,
  ExecutionContext,
  OrderRepository,
  OrderService,
  RequestIdGenerator,
  AsyncPaymentGateway,
} from "./mock/example00";

describe("Container integration tests", () => {
  let container: Container;

  beforeEach(() => {
    container = new Container();

    container.add(AppConfig).self().singleton();

    container.add(Logger).self().singleton();

    container
      .add(DatabaseClient)
      .self()
      .inject([AppConfig, Logger])
      .singleton();

    container
      .add(ExecutionContext)
      .factory((rId: string, uId: string) => new ExecutionContext(rId, uId))
      .scoped();

    container
      .add(OrderRepository)
      .self()
      .inject([DatabaseClient, ExecutionContext])
      .scoped();

    container
      .add(OrderService)
      .self()
      .inject([OrderRepository, ExecutionContext])
      .scoped();

    container.add(RequestIdGenerator).self().transient();

    container
      .add(AsyncPaymentGateway)
      .asyncFactory(async (database: DatabaseClient) => {
        await Promise.resolve();
        return new AsyncPaymentGateway(database);
      })
      .inject([DatabaseClient])
      .singleton();
  });

  describe("Singleton lifecycle", () => {
    it("returns the same instance on repeated resolutions", () => {
      const first = container.get(DatabaseClient);
      const second = container.get(DatabaseClient);

      expect(first).toBe(second);
    });

    it("shares singleton dependencies across scoped services", () => {
      const scopeA = container.scope("request-a");
      const scopeB = container.scope("request-b");

      const database = container.get(DatabaseClient);

      expect(database).toBe(container.get(DatabaseClient));
      expect(scopeA.get(DatabaseClient)).toBe(database);
      expect(scopeB.get(DatabaseClient)).toBe(database);
    });
  });

  describe("Transient lifecycle", () => {
    it("creates a new instance on each resolution", () => {
      const first = container.get(RequestIdGenerator);
      const second = container.get(RequestIdGenerator);

      expect(first).not.toBe(second);
      expect(first.id).not.toBe(second.id);
    });
  });

  describe("Scoped lifecycle", () => {
    it("isolates scoped instances between scopes", () => {
      const scopeA = container.scope("request-a");
      const scopeB = container.scope("request-b");

      scopeA.set(ExecutionContext, new ExecutionContext("a", "user-a"));
      scopeB.set(ExecutionContext, new ExecutionContext("b", "user-b"));

      const serviceA = scopeA.get(OrderService);
      const serviceB = scopeB.get(OrderService);

      expect(serviceA).not.toBe(serviceB);
      expect(serviceA.repository).not.toBe(serviceB.repository);
      expect(serviceA.context.requestId).toBe("a");
      expect(serviceB.context.requestId).toBe("b");
    });

    it("reuses a scoped instance inside the same scope", () => {
      const scope = container.scope("request-a");

      scope.set(ExecutionContext, new ExecutionContext("a", "user-a"));

      const first = scope.get(OrderService);
      const second = scope.get(OrderService);

      expect(first).toBe(second);
      expect(first.repository).toBe(second.repository);
    });
  });

  describe("Async providers", () => {
    it("resolves an async factory", async () => {
      const gateway = await container.getAsync(AsyncPaymentGateway);

      expect(gateway).toBeInstanceOf(AsyncPaymentGateway);
      expect(gateway.database).toBe(container.get(DatabaseClient));
    });

    it("reuses the singleton resolved asynchronously", async () => {
      const first = await container.getAsync(AsyncPaymentGateway);
      const second = await container.getAsync(AsyncPaymentGateway);

      expect(first).toBe(second);
    });

    it("deduplicates concurrent async singleton resolutions", async () => {
      const [first, second, third] = await Promise.all([
        container.getAsync(AsyncPaymentGateway),
        container.getAsync(AsyncPaymentGateway),
        container.getAsync(AsyncPaymentGateway),
      ]);

      expect(first).toBe(second);
      expect(second).toBe(third);
    });
  });

  describe("Dependency validation", () => {
    it("throws when resolving an unregistered token", () => {
      class UnknownService {}

      expect(() => container.get(UnknownService)).toThrow();
    });

    it("detects circular dependencies", () => {
      class A {}
      class B {}

      container.add(A).self().inject([B]).transient();
      container.add(B).self().inject([A]).transient();

      expect(() => container.check()).toThrow();
    });

    it("rejects synchronous resolution of async providers", () => {
      expect(() => container.get(AsyncPaymentGateway)).toThrow();
    });
  });
});
