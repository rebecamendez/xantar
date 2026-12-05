export type DomainErrorKind = 'not_found' | 'conflict' | 'rule_violation' | 'forbidden';

/** `code` is stable and machine-readable; `message` is for humans. */
export abstract class DomainError extends Error {
  public abstract readonly kind: DomainErrorKind;
  public abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
