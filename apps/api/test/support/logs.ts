import type { DestinationStream } from 'pino';

export type LogLine = Record<string, unknown> & { readonly level: string; readonly msg: string };

export class TestLogs implements DestinationStream {
  private readonly written: string[] = [];

  public write(line: string): void {
    this.written.push(line);
  }

  public lines(): LogLine[] {
    return this.written.map((line) => JSON.parse(line) as LogLine);
  }

  public wideEvents(): LogLine[] {
    return this.lines().filter((line) => 'outcome' in line);
  }

  public clear(): void {
    this.written.length = 0;
  }
}
