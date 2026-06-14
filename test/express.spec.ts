import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { Container } from "../src";
import * as crypto from "crypto";
import express, { Application } from "express";
import { scopedMiddleware, ScopedRequest } from "./mock";

class ReqCtx {
  readonly reqId: string = crypto.randomUUID();
}

const AUTH_CTX = Symbol("AUTH_CTX");
type UserCtx = { username: string };

describe("Express", () => {
  let app: Application;

  beforeAll(() => {
    // container config
    const container = new Container();
    container.scoped(ReqCtx).toSelf();
    container.scoped(AUTH_CTX).none();

    // express config
    app = express();
    app.use(scopedMiddleware(container));
    app.use((req, _res, next) => {
      const userId = req.headers["x-user-id"] as string;
      const scope = (req as ScopedRequest).scope;
      scope.set(AUTH_CTX, { username: userId });
      next();
    });

    // routes
    app.get("/req-id", (req, res) => {
      const scope = (req as ScopedRequest)["scope"];
      const ctx = scope.get(ReqCtx);
      res.json({ reqId: ctx.reqId });
    });

    app.get("/me", (req, res) => {
      const scope = (req as ScopedRequest)["scope"];
      const user = scope.get<UserCtx>(AUTH_CTX);
      res.json({ username: user.username });
    });
  });

  it("should create different scoped instances per request", async () => {
    const r1 = await request(app).get("/req-id");
    const r2 = await request(app).get("/req-id");
    expect(r1.body.reqId).not.toBe(r2.body.reqId);
  });

  it("isolates users per request", async () => {
    const r1 = await request(app).get("/me").set("x-user-id", "admin");
    const r2 = await request(app).get("/me").set("x-user-id", "user");
    expect(r1.body.username).toBe("admin");
    expect(r2.body.username).toBe("user");
  });
});
