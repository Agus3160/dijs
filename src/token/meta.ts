import { Provider } from "./provider";

export type Scopes = "singleton" | "transient" | "scoped";

export type Metadata<T> = {
  provider: Provider<T>;
  pending?: Promise<T>;
  resolved: boolean;
  scope: Scopes;
};

export type AnyMetadata = Metadata<any>;
