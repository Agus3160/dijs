import { Inject, Injectable, MK } from "../src/decorator";
import { test, describe, expect } from "vitest";
import { merge } from "./mock/merge";
import "reflect-metadata";

const CORS = "CORS";
type CorsConfig = {
  origin: string;
};

@Injectable()
class A {}

@Injectable()
class CorsService {
  constructor(
    private readonly a: A,
    @Inject(CORS) private readonly config: CorsConfig,
  ) {}
}

describe("@Inject", () => {
  test("should register explicit tokens", () => {
    expect(Reflect.getOwnMetadata(MK.DIInject, CorsService)).toStrictEqual({
      1: "CORS",
    });
  });
});

describe("@Injectable", () => {
  test("should expose constructor dependencies", () => {
    expect(Reflect.getMetadata(MK.ConstructType, CorsService)).toStrictEqual([
      A,
      Object,
    ]);
  });
});

describe("Merge dependencies", () => {
  test("should merge reflected types and explicit tokens", () => {
    const dependencies = merge(CorsService);
    expect(dependencies).toStrictEqual([A, "CORS"]);
  });
});
