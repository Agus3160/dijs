import { ran } from "./utils";

export class EnvService {
  get(key: string) {
    return `${key}.${ran(12)}`;
  }
}
