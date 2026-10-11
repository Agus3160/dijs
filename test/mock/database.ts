export class Database {
  connected = false;

  constructor(readonly url?: string) {}

  public async connect(): Promise<void> {
    this.connected = true;
    return Promise.resolve();
  }

  public async disconnect(): Promise<void> {
    this.connected = false;
    return Promise.resolve();
  }
}
