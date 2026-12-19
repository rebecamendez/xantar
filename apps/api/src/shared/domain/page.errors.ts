import { DomainError } from './domain-error.js';

export class InvalidCursorError extends DomainError {
  public readonly kind = 'invalid_input';
  public readonly code = 'pagination.invalid_cursor';

  constructor() {
    super('The cursor is not valid: ask for the first page again.');
  }
}
