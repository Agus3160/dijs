import { Scope } from "../../src";
import { Request } from "express";

type UserCtx = { username: string };

export type ScopedRequest = Request & { scope: Scope; user: UserCtx };
