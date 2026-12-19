import type { Actor } from '#shared/domain/actor.js';

import {
  ReservationNotFoundError,
  ReservationNotModifiableError,
  TooLateToModifyError,
} from '../reservation.errors.js';
import type { Reservation } from '../reservation.js';
import { CANCELLATION_NOTICE_HOURS } from './cancellation.policy.js';

/**
 * A customer modifies their own reservation until 2 hours before it starts; staff, any time.
 * Another customer's reservation is "not found", so the answer never says that it exists.
 */
export function assertMayModify(actor: Actor, reservation: Reservation, now: Temporal.Instant): void {
  if (actor.kind === 'customer' && actor.customerId !== reservation.customerId) {
    throw new ReservationNotFoundError(reservation.id);
  }
  if (!reservation.isActive()) throw new ReservationNotModifiableError();

  const lastMoment = reservation.slot.start.subtract({ hours: CANCELLATION_NOTICE_HOURS });
  if (actor.kind === 'customer' && Temporal.Instant.compare(now, lastMoment) > 0) {
    throw new TooLateToModifyError(CANCELLATION_NOTICE_HOURS);
  }
}
