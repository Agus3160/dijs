import { MK } from "../../src/decorator";
import { Token } from "../../src/model";
import { TokenMetadata } from "../../src/types";

export const merge = (Target: Function): Token<unknown>[] => {
  const tokens: TokenMetadata = Reflect.getOwnMetadata(MK.DIInject, Target);
  const dependencies: Function[] = Reflect.getMetadata(
    MK.ConstructType,
    Target,
  );

  return dependencies.map((d, i) => {
    return tokens[i] !== undefined ? tokens[i] : (d as Token<unknown>);
  });
};
