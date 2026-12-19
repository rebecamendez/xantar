import { DomainError } from '../../../shared/domain/domain-error.js';

// `code` is part of the public contract: never rename one.

export class InvalidRestaurantTimeZoneError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'restaurant.invalid_time_zone';

  constructor(value: unknown) {
    super(`Restaurant time zone must be a valid IANA time zone, got ${String(value)}.`);
  }
}
