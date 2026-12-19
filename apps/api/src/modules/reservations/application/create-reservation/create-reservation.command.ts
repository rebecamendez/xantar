import type { TableZone } from '#modules/reservations/domain/bookable-restaurant.js';
import type { ReservationStatus } from '#modules/reservations/domain/reservation.js';
import type { Actor } from '#shared/domain/actor.js';

export type { Actor, ReservationStatus, TableZone };
export { TABLE_ZONES } from '#modules/reservations/domain/bookable-restaurant.js';
export { RESERVATION_STATUSES } from '#modules/reservations/domain/reservation.js';

export interface CreateReservationCommand {
  readonly actor: Actor;
  readonly restaurantId: string;
  readonly customerId: string;
  readonly partySize: number;
  readonly date: string; // YYYY-MM-DD, restaurant's time zone
  readonly time: string; // HH:mm, restaurant's time zone
  readonly zone?: TableZone | undefined;
}

export interface CreateReservationResult {
  readonly reservationId: string;
  readonly tableCode: string;
  readonly status: ReservationStatus;
  readonly startsAt: Temporal.Instant;
  readonly endsAt: Temporal.Instant;
  readonly timeZone: string;
}
