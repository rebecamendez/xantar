import type { TableZone } from '#modules/reservations/domain/bookable-restaurant.js';
import type { ReservationTiming } from '#modules/reservations/domain/ports/reservation-repository.port.js';
import type { ReservationStatus } from '#modules/reservations/domain/reservation.js';

export { TABLE_ZONES } from '#modules/reservations/domain/bookable-restaurant.js';
export { RESERVATION_TIMINGS } from '#modules/reservations/domain/ports/reservation-repository.port.js';
export { RESERVATION_STATUSES } from '#modules/reservations/domain/reservation.js';

export interface ListMyReservationsQuery {
  readonly customerId: string;
  readonly when: ReservationTiming;
  readonly limit: number;
  /** What a previous page answered as `nextCursor`, or `null` for the first page. */
  readonly cursor: string | null;
}

export interface MyReservation {
  readonly reservationId: string;
  readonly restaurantId: string;
  readonly restaurantName: string;
  readonly date: string; // YYYY-MM-DD, restaurant's time zone
  readonly time: string; // HH:mm, restaurant's time zone
  readonly partySize: number;
  readonly status: ReservationStatus;
  readonly tableCode: string;
  readonly zone: TableZone;
}

export interface ListMyReservationsResult {
  readonly reservations: readonly MyReservation[];
  /** `null` on the last page. */
  readonly nextCursor: string | null;
}
