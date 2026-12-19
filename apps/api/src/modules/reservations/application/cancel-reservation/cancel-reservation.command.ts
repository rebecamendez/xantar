import type { ReservationStatus } from '#modules/reservations/domain/reservation.js';
import type { Actor } from '#shared/domain/actor.js';

export { RESERVATION_STATUSES } from '#modules/reservations/domain/reservation.js';

export interface CancelReservationCommand {
  readonly actor: Actor;
  readonly restaurantId: string;
  readonly reservationId: string;
}

export interface CancelReservationResult {
  readonly reservationId: string;
  readonly status: ReservationStatus;
}
