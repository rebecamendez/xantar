import { DomainError } from '#shared/domain/domain-error.js';

// `code` is part of the public contract: never rename one.

export class RestaurantNotFoundError extends DomainError {
  public readonly kind = 'not_found';
  public readonly code = 'reservation.restaurant_not_found';

  constructor(restaurantId: string) {
    super(`Restaurant ${restaurantId} does not exist.`);
  }
}

export class CustomerNotFoundError extends DomainError {
  public readonly kind = 'not_found';
  public readonly code = 'reservation.customer_not_found';

  constructor(customerId: string) {
    super(`Customer ${customerId} does not exist.`);
  }
}

export class NotYourReservationError extends DomainError {
  public readonly kind = 'forbidden';
  public readonly code = 'reservation.not_yours';

  constructor() {
    super('Customers can only act on their own reservations.');
  }
}

/** Also answered for another customer's reservation, so nobody can tell which ids exist. */
export class ReservationNotFoundError extends DomainError {
  public readonly kind = 'not_found';
  public readonly code = 'reservation.not_found';

  constructor(reservationId: string) {
    super(`Reservation ${reservationId} does not exist.`);
  }
}

export class InvalidPartySizeError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'reservation.invalid_party_size';

  constructor(value: number) {
    super(`Party size must be a whole number of at least 1, got ${String(value)}.`);
  }
}

export class InvalidReservationTimeError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'reservation.invalid_time';

  constructor(date: string, time: string) {
    super(`"${date} ${time}" is not a valid local date (YYYY-MM-DD) and time (HH:mm).`);
  }
}

export class ReservationInThePastError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'reservation.in_the_past';

  constructor() {
    super('Reservations must start in the future.');
  }
}

export class MisalignedStartTimeError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'reservation.misaligned_start_time';

  constructor(slotIntervalMinutes: number) {
    super(`Reservations start every ${String(slotIntervalMinutes)} minutes.`);
  }
}

export class OutsideOpenShiftError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'reservation.outside_open_shift';

  constructor() {
    super('The restaurant has no open shift at that time.');
  }
}

export class CustomerBlockedError extends DomainError {
  public readonly kind = 'forbidden';
  public readonly code = 'reservation.customer_blocked';

  constructor() {
    super('The customer has too many no-shows to book.');
  }
}

export class PartyTooLargeError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'reservation.party_too_large';

  constructor(partySize: number, maxCapacity: number) {
    super(`No table can seat a party of ${String(partySize)}.`, { maxCapacity });
  }
}

export class NoTableAvailableError extends DomainError {
  public readonly kind = 'conflict';
  public readonly code = 'reservation.no_table_available';

  constructor() {
    super('No table is free for that party size and time.');
  }
}

/** Raised by the repository when a concurrent reservation took the slot first. */
export class SlotAlreadyTakenError extends DomainError {
  public readonly kind = 'conflict';
  public readonly code = 'reservation.slot_already_taken';

  constructor() {
    super('That table was just booked for an overlapping time.');
  }
}

export class ReservationNotCancellableError extends DomainError {
  public readonly kind = 'conflict';
  public readonly code = 'reservation.not_cancellable';

  constructor() {
    super('Only an active reservation can be cancelled.');
  }
}

export class TooLateToCancelError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'reservation.too_late_to_cancel';

  constructor(minimumNoticeHours: number) {
    super(`Customers can cancel up to ${String(minimumNoticeHours)} hours before the reservation starts.`);
  }
}

export class ReservationNotMarkableError extends DomainError {
  public readonly kind = 'conflict';
  public readonly code = 'reservation.not_markable_as_no_show';

  constructor() {
    super('Only a confirmed reservation can be marked as a no-show.');
  }
}

export class ReservationNotStartedError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'reservation.not_started';

  constructor() {
    super('A reservation can be marked as a no-show only once it has started.');
  }
}

export class ReservationNotModifiableError extends DomainError {
  public readonly kind = 'conflict';
  public readonly code = 'reservation.not_modifiable';

  constructor() {
    super('Only an active reservation can be modified.');
  }
}

export class TooLateToModifyError extends DomainError {
  public readonly kind = 'rule_violation';
  public readonly code = 'reservation.too_late_to_modify';

  constructor(minimumNoticeHours: number) {
    super(`Customers can modify a reservation up to ${String(minimumNoticeHours)} hours before it starts.`);
  }
}
