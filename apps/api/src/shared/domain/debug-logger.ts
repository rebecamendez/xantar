import type { LogFields } from './log-fields.js';

/** What use cases may log: a step worth seeing when debugging, never how a request ended. */
export abstract class DebugLogger {
  public abstract debug(message: string, fields?: LogFields): void;
}
