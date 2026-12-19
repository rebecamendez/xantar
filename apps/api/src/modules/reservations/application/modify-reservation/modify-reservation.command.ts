import type { ReservationStatus } from '#modules/reservations/domain/reservation.js';
import type { Actor } from '#shared/domain/actor.js';

export type { Actor, ReservationStatus };
export { RESERVATION_STATUSES } from '#modules/reservations/domain/reservation.js';

export interface ModifyReservationCommand {
  readonly actor: Actor;
  readonly restaurantId: string;
  readonly reservationId: string;
  readonly partySize: number;
  readonly time: string; // HH:mm, restaurant's time zone; the date stays
}

export interface ModifyReservationResult {
  readonly reservationId: string;
  readonly tableCode: string;
  readonly status: ReservationStatus;
  readonly startsAt: Temporal.Instant;
  readonly endsAt: Temporal.Instant;
  readonly timeZone: string;
}
