import { bench, describe } from "vitest";
import { Container } from "../../src/";

class Config {
  readonly value = 42;
}

class Repository {
  constructor(readonly config: Config) {}
}

class Service {
  constructor(readonly repository: Repository) {}
}

class Request {
  readonly id = Symbol("request-id");
}

function createContainer() {
  const container = new Container();

  container.add(Config).self().singleton();
  container.add(Repository).self().inject([Config]).transient();
  container.add(Service).self().inject([Repository]).transient();
  container.add(Request).self().scoped();

  container.check();

  return container;
}

describe("Container performance", () => {
  const container = createContainer();
  const scope = container.scope("benchmark");

  bench("get singleton", () => {
    container.get(Config);
  });

  bench("get transient", () => {
    container.get(Service);
  });

  bench("scope creation", () => {
    container.scope();
  });

  bench("scoped resolution", () => {
    scope.get(Request);
  });
});
