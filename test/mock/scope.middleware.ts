import { RequestHandler } from "express";
import { Container } from "../../src";
import { ScopedRequest } from "./request";

export const scopedMiddleware = (container: Container): RequestHandler => {
  return (req, _res, next): void => {
    const scope = container.createScope();
    (req as ScopedRequest)["scope"] = scope;
    next();
  };
};
