import type { LogFields } from './log-fields.js';

export type DomainErrorKind = 'not_found' | 'conflict' | 'rule_violation' | 'forbidden' | 'invalid_input';

/** `code` is stable and machine-readable; `message` is for humans; `logFields` are data that explain the refusal in the wide event. */
export abstract class DomainError extends Error {
  public abstract readonly kind: DomainErrorKind;
  public abstract readonly code: string;

  constructor(
    message: string,
    public readonly logFields: LogFields = {},
  ) {
    super(message);
    this.name = new.target.name;
  }
}
