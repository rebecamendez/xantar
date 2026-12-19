import type { Actor } from '#shared/domain/actor.js';

import {
  ReservationNotCancellableError,
  ReservationNotFoundError,
  TooLateToCancelError,
} from '../reservation.errors.js';
import type { Reservation } from '../reservation.js';

export const CANCELLATION_NOTICE_HOURS = 2;

/**
 * A customer cancels their own reservation until 2 hours before it starts; staff and service accounts, any time.
 * Another customer's reservation is "not found", so the answer never says that it exists.
 */
export function assertMayCancel(actor: Actor, reservation: Reservation, now: Temporal.Instant): void {
  if (actor.kind === 'customer' && actor.customerId !== reservation.customerId) {
    throw new ReservationNotFoundError(reservation.id);
  }
  if (!reservation.isActive()) throw new ReservationNotCancellableError();

  const lastMoment = reservation.slot.start.subtract({ hours: CANCELLATION_NOTICE_HOURS });
  if (actor.kind === 'customer' && Temporal.Instant.compare(now, lastMoment) > 0) {
    throw new TooLateToCancelError(CANCELLATION_NOTICE_HOURS);
  }
}
