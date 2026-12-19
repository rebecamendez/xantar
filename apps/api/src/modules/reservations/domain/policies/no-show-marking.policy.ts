import { ReservationNotMarkableError, ReservationNotStartedError } from '../reservation.errors.js';
import type { Reservation } from '../reservation.js';

/** A no-show is a confirmed reservation whose party never arrived, so it can only be marked once it has started. */
export function assertMayMarkNoShow(reservation: Reservation, now: Temporal.Instant): void {
  if (reservation.status !== 'confirmed') throw new ReservationNotMarkableError();
  if (Temporal.Instant.compare(now, reservation.slot.start) < 0) throw new ReservationNotStartedError();
}
