import type { Actor } from '../../../../shared/domain/actor.js';
import { NotYourReservationError } from '../reservation.errors.js';

/** A customer books only for themselves; staff and service accounts book for anyone. */
export function assertMayActFor(actor: Actor, customerId: string): void {
  if (actor.kind === 'customer' && actor.customerId !== customerId) throw new NotYourReservationError();
}
