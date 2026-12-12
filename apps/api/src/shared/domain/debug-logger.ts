import type { LogFields } from './log-fields.js';

/** The only logger a use case sees: a step worth seeing when debugging. How a request ended is the wide event's job. */
export abstract class DebugLogger {
  public abstract debug(message: string, fields?: LogFields): void;
}
