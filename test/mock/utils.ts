import * as crypto from "crypto";

export const ran = (len: number = 12): string =>
  crypto.randomBytes(len).toString("hex");

export const toMB = (bytes: number) => Number((bytes / 1024 / 1024).toFixed(2));
