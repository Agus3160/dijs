export class AppConfig {
  readonly databaseUrl = "postgres://test";
}

export class Logger {
  readonly messages: string[] = [];

  log(message: string) {
    this.messages.push(message);
  }
}

export class DatabaseClient {
  constructor(
    readonly config: AppConfig,
    readonly logger: Logger,
  ) {}
}

export class ExecutionContext {
  constructor(
    readonly requestId: string,
    readonly userId: string,
  ) {}
}

export class OrderRepository {
  constructor(
    readonly database: DatabaseClient,
    readonly context: ExecutionContext,
  ) {}
}

export class OrderService {
  constructor(
    readonly repository: OrderRepository,
    readonly context: ExecutionContext,
  ) {}
}

export class RequestIdGenerator {
  readonly id = Symbol("request-id");
}

export class AsyncPaymentGateway {
  constructor(readonly database: DatabaseClient) {}
}
