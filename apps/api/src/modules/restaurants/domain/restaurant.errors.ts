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

export class TableNotFoundError extends DomainError {
  public readonly kind = 'not_found';
  public readonly code = 'table.not_found';

  constructor(tableId: string) {
    super(`Table ${tableId} does not exist in this restaurant.`);
  }
}

export class TableCodeTakenError extends DomainError {
  public readonly kind = 'conflict';
  public readonly code = 'table.code_taken';

  constructor(tableCode: string) {
    super(`This restaurant already has a table with the code ${tableCode}.`);
  }
}

export class TableInUseError extends DomainError {
  public readonly kind = 'conflict';
  public readonly code = 'table.has_upcoming_reservations';

  constructor() {
    super('The table has reservations to come: cancel or move them first.');
  }
}

export class TableTooSmallError extends DomainError {
  public readonly kind = 'conflict';
  public readonly code = 'table.too_small_for_reservations';

  constructor(largestPartySize: number) {
    super(`The table has a reservation for ${String(largestPartySize)} people to come.`);
  }
}
