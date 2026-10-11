# tiny-di.js

**A lightweight, type-safe dependency injection container for TypeScript.**

`tiny-di.js` helps you manage dependencies without coupling your application to concrete implementations. Register services once, declare their dependencies explicitly, and let the container handle object creation and lifecycle management.

- **Explicit dependency injection** — no decorators, reflection, or compiler configuration.
- **Type-safe tokens** — use classes, strings, or symbols to identify dependencies.
- **Flexible providers** — register values, classes, synchronous factories, or asynchronous factories.
- **Lifecycle management** — choose between singleton, transient, and scoped registrations.
- **Async initialization** — initialize singleton services backed by asynchronous factories before your application starts.
- **Circular dependency detection** — validate your dependency graph before resolving services.
- **Lightweight API** — a small surface area that is easy to learn and test.

## Installation

```bash
npm install tiny-di.js
```

```bash
pnpm add tiny-di.js
```

```bash
yarn add tiny-di.js
```

> Replace `tiny-di.js` with the published package name if it differs from your npm package name.

## Quick start

Create a container, register a service, and resolve it.

```ts
import { Container } from "tiny-di.js";

class Logger {
  log(message: string) {
    console.log(`[app] ${message}`);
  }
}

const container = new Container();

container.add(Logger).self().singleton();

const logger = container.get(Logger);

logger.log("Hello, dependency injection!");
```

That's it. No decorators, reflection metadata, or framework integration required.

## Core concepts

### 1. Tokens

A token identifies a dependency in the container. `tiny-di.js` supports three token types:

| Token             | Example              |
| ----------------- | -------------------- |
| Class constructor | `Logger`             |
| String            | `"DATABASE_URL"`     |
| Symbol            | `Symbol("DATABASE")` |

Use classes for services and symbols for dependencies that need explicit, collision-resistant identifiers.

```ts
import { Container } from "tiny-di.js";

const CONFIG = Symbol("CONFIG");

const container = new Container();

container.add(CONFIG).value({ environment: "production" }).singleton();

const config = container.get(CONFIG);

console.log(config.environment);
```

### 2. Providers

A provider defines how a dependency is created.

#### Value providers

Use `.value()` to register an existing value.

```ts
const config = {
  apiUrl: "https://api.example.com",
};

container.add("config").value(config).singleton();
```

The registered value is available directly without constructing an object.

#### Class providers

Use `.type()` to register a class implementation or `.self()` when the token itself is the class to instantiate.

```ts
class Database {
  connect() {
    console.log("Connected");
  }
}

container.add(Database).self().singleton();
```

To associate an abstract token with a concrete implementation:

```ts
interface UserRepository {
  findById(id: string): Promise<unknown>;
}

const USER_REPOSITORY = Symbol("USER_REPOSITORY");

class SqlUserRepository implements UserRepository {
  async findById(id: string) {
    return { id };
  }
}

container.add(USER_REPOSITORY).type(SqlUserRepository).singleton();
```

#### Factory providers

Use `.factory()` when a dependency requires custom construction logic.

```ts
class ApiClient {
  constructor(public readonly baseUrl: string) {}
}

container
  .add(ApiClient)
  .factory((baseUrl: string) => new ApiClient(baseUrl))
  .inject(["API_URL"])
  .singleton();

container.add("API_URL").value("https://api.example.com").singleton();

const client = container.get(ApiClient);
```

The container resolves the declared imports and passes them to the factory in the same order.

#### Asynchronous factory providers

Use `.asyncFactory()` for dependencies that require asynchronous initialization, such as loading configuration or connecting to an external service.

```ts
class DatabaseConnection {
  constructor(public readonly url: string) {}

  static async connect(url: string) {
    // Initialize the connection here.
    return new DatabaseConnection(url);
  }
}

container
  .add(DatabaseConnection)
  .asyncFactory((url: string) => DatabaseConnection.connect(url))
  .inject(["DATABASE_URL"])
  .singleton();

container
  .add("DATABASE_URL")
  .value("postgres://localhost:5432/app")
  .singleton();

await container.bootstrap();

const database = await container.getAsync(DatabaseConnection);
```

**Important:** asynchronous factories cannot be resolved with `get()`. Use `getAsync()` instead.

## Dependency injection

Declare dependencies with `.inject()`. The order of the tokens determines the order of the constructor or factory arguments.

```ts
class Logger {
  log(message: string) {
    console.log(message);
  }
}

class UserService {
  constructor(
    private readonly logger: Logger,
    private readonly apiUrl: string,
  ) {}

  getUsers() {
    this.logger.log(`Fetching users from ${this.apiUrl}`);
  }
}

const container = new Container();

container.add(Logger).self().singleton();

container.add("API_URL").value("https://api.example.com").singleton();

container
  .add(UserService)
  .type(UserService)
  .inject([Logger, "API_URL"])
  .singleton();

container.get(UserService).getUsers();
```

Dependencies are resolved recursively. Register the complete dependency graph before calling `check()`, `bootstrap()`, or resolving a service.

## Service lifetimes

Every registration supports three lifetimes.

| Lifetime  | Method         | Intended behavior                            |
| --------- | -------------- | -------------------------------------------- |
| Singleton | `.singleton()` | Reuse one instance from the container cache. |
| Transient | `.transient()` | Create a new instance for each resolution.   |
| Scoped    | `.scoped()`    | Reuse an instance within a particular scope. |

### Singleton

A singleton is cached by the container and reused across subsequent resolutions.

```ts
container.add(Logger).self().singleton();

const first = container.get(Logger);
const second = container.get(Logger);

console.log(first === second); // true
```

### Transient

A transient service is intended to be constructed for each resolution.

```ts
container.add(Logger).self().transient();

const first = container.get(Logger);
const second = container.get(Logger);

console.log(first === second); // false
```

### Scoped

A scoped service is intended to have one instance per scope.

```ts
class RequestContext {
  readonly requestId = crypto.randomUUID();
}

container.add(RequestContext).self().scoped();

const requestA = container.scope("request-a");
const requestB = container.scope("request-b");

const contextA1 = requestA.get(RequestContext);
const contextA2 = requestA.get(RequestContext);
const contextB = requestB.get(RequestContext);

console.log(contextA1 === contextA2); // true
console.log(contextA1 === contextB); // false
```

Use scopes to isolate state between HTTP requests, jobs, or other independent execution contexts.

> Scope isolation applies to synchronous resolution through `Scope.get()`. The current asynchronous resolution implementation does not yet provide equivalent scoped and transient lifecycle guarantees.

## Asynchronous initialization

The container provides `bootstrap()` to initialize asynchronous singleton providers before serving requests or executing application logic.

```ts
const container = new Container();

container
  .add("CONFIG")
  .asyncFactory(async () => {
    return {
      apiUrl: "https://api.example.com",
    };
  })
  .singleton();

await container.bootstrap();

const config = await container.getAsync("CONFIG");

console.log(config.apiUrl);
```

`bootstrap()` performs dependency graph validation and resolves registered asynchronous singleton providers.

Use `getAsync()` when resolving asynchronous dependencies. `get()` remains synchronous and throws if it encounters an asynchronous factory that needs to be executed.

```ts
const config = await container.getAsync("CONFIG");
```

For applications that require asynchronous startup, call `bootstrap()` before accepting requests or running application tasks.

## Dependency validation

Use `check()` to validate registered dependency graphs without instantiating the services.

```ts
container
  .add("A")
  .factory(() => 1)
  .singleton();

container
  .add("B")
  .factory((a: number) => a + 1)
  .inject(["A"])
  .singleton();

container.check();
```

The container detects missing registrations and circular dependencies.

For example:

```ts
container
  .add("A")
  .factory((b: unknown) => b)
  .inject(["B"])
  .singleton();

container
  .add("B")
  .factory((a: unknown) => a)
  .inject(["A"])
  .singleton();

container.check();
// Throws: Circular dependency detected: A -> B -> A
```

Run validation during application startup to catch configuration errors before they affect runtime behavior.

## API reference

### `Container`

| Method            | Description                                                    |
| ----------------- | -------------------------------------------------------------- |
| `add(token)`      | Creates a registration builder for a token.                    |
| `get(token)`      | Resolves a dependency synchronously.                           |
| `getAsync(token)` | Resolves a dependency asynchronously.                          |
| `check()`         | Validates dependency registrations and detects cycles.         |
| `bootstrap()`     | Validates the graph and initializes async singleton providers. |
| `scope(id?)`      | Creates an isolated scope for scoped synchronous resolutions.  |
| `meta(token)`     | Returns the registration metadata, if present.                 |

### `MetadataBuilder`

| Method             | Description                                               |
| ------------------ | --------------------------------------------------------- |
| `value(value)`     | Registers an existing value.                              |
| `self()`           | Registers the token class as its own implementation.      |
| `type(target)`     | Registers a class implementation.                         |
| `factory(fn)`      | Registers a synchronous factory.                          |
| `asyncFactory(fn)` | Registers an asynchronous factory.                        |
| `inject(tokens)`   | Declares the dependencies passed to a class or factory.   |
| `singleton()`      | Sets the singleton lifetime and commits the registration. |
| `transient()`      | Sets the transient lifetime and commits the registration. |
| `scoped()`         | Sets the scoped lifetime and commits the registration.    |

**Registration note:** finish each registration with a lifetime method. The current builder commits metadata when one of `singleton()`, `transient()`, or `scoped()` is called. These lifetime methods return `void`, so they should be the final call in a registration chain.

### `Scope`

| Method              | Description                               |
| ------------------- | ----------------------------------------- |
| `get(token)`        | Resolves a dependency in the scope.       |
| `getCached(token)`  | Retrieves an existing scoped cache entry. |
| `set(token, value)` | Stores a value in the scope cache.        |

## Error handling

`tiny-di.js` reports configuration and resolution errors through exceptions.

| Error                                    | Cause                                                                      |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| Missing metadata                         | A requested token has not been registered.                                 |
| Circular dependency                      | A dependency graph contains a cycle.                                       |
| Missing scope                            | A scoped token is resolved directly through the container without a scope. |
| Async provider in synchronous resolution | `get()` attempts to execute an asynchronous factory.                       |

These errors are useful during development and can be detected early by calling `check()` and `bootstrap()` at application startup.

## Design principles

- **Explicit over implicit:** dependencies are declared in registrations instead of inferred through reflection.
- **Minimal configuration:** no decorators or TypeScript compiler plugins are required.
- **Composition over coupling:** consumers depend on tokens and registered providers.
- **Predictable initialization:** asynchronous startup can be handled explicitly.
- **Testability:** replace implementations with values or factories to isolate units under test.

## Roadmap

Potential improvements include:

- Full scoped and transient lifecycle support for asynchronous resolution.
- Async resolution that consistently honors all provider lifetimes.
- Registration validation for unresolved or incomplete builders.
- Improved support for interface-based tokens and typed injection helpers.
- Disposal hooks for resources such as database connections.
- Comprehensive examples for testing, HTTP request scopes, and application startup.

## Contributing

Contributions, bug reports, and feature requests are welcome. Please include a clear description of the expected behavior and relevant tests when proposing changes.
