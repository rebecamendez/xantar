import type { TableZone } from '#modules/reservations/domain/bookable-restaurant.js';
import type { ReservationStatus } from '#modules/reservations/domain/reservation.js';

export { TABLE_ZONES } from '#modules/reservations/domain/bookable-restaurant.js';
export { RESERVATION_STATUSES } from '#modules/reservations/domain/reservation.js';

export interface ListDayReservationsQuery {
  readonly restaurantId: string;
  readonly date: string; // YYYY-MM-DD, restaurant's time zone
}

export interface DayReservation {
  readonly reservationId: string;
  readonly time: string; // HH:mm, restaurant's time zone
  readonly partySize: number;
  readonly status: ReservationStatus;
  readonly tableCode: string;
  readonly zone: TableZone;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerNoShowCount: number;
}

export interface ListDayReservationsResult {
  readonly date: string;
  readonly noShowThreshold: number;
  readonly reservations: readonly DayReservation[];
}
