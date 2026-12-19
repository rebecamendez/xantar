import { DomainError } from '#shared/domain/domain-error.js';

// `code` is part of the public contract: never rename one.

export class InvalidRestaurantTimeZoneError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'restaurant.invalid_time_zone';

  constructor(value: unknown) {
    super(`Restaurant time zone must be a valid IANA time zone, got ${String(value)}.`);
  }
}

export class RestaurantNotFoundError extends DomainError {
  public readonly kind = 'not_found';
  public readonly code = 'restaurant.not_found';

  constructor(restaurantId: string) {
    super(`Restaurant ${restaurantId} does not exist.`);
  }
}

export class InvalidShiftHoursError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'shift.invalid_hours';

  constructor() {
    super('A shift must close after it opens, on the same day.');
  }
}

export class ShiftOverlapsError extends DomainError {
  public readonly kind = 'conflict';
  public readonly code = 'shift.overlaps';

  constructor() {
    super('A shift cannot overlap another shift of the same day.');
  }
}

export class ShiftNotFoundError extends DomainError {
  public readonly kind = 'not_found';
  public readonly code = 'shift.not_found';

  constructor(shiftId: string) {
    super(`Shift ${shiftId} does not exist in this restaurant.`);
  }
}
