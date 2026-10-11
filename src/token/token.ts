import { ClassConstructor } from "../types";

export type Token<T> = string | symbol | ClassConstructor<T>;

export type AnyToken = Token<any>;
