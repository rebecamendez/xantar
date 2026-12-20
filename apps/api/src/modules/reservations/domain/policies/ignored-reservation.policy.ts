import type { Actor } from '#shared/domain/actor.js';

import type { Reservation } from '../reservation.js';

/** A customer may leave out only their own reservation: naming another's changes nothing, so it never says it exists. */
export function chooseLeftOut(
  actor: Actor,
  reservation: Reservation,
  ignoredReservationId: string | undefined,
): boolean {
  if (reservation.id !== ignoredReservationId) return false;
  return actor.kind !== 'customer' || actor.customerId === reservation.customerId;
}
