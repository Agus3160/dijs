import { Token } from "../model";
import { MK } from "./metadata-keys";
import { TokenMetadata } from "../types";

export const Inject = <T>(token: Token<T>): ParameterDecorator => {
  return (Target, _key, i) => {
    const prev: TokenMetadata =
      Reflect.getOwnMetadata(MK.DIInject, Target) || {};

    prev[i] = token;

    Reflect.defineMetadata(MK.DIInject, prev, Target);
  };
};
