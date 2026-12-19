import type { ReservationStatus } from '#modules/reservations/domain/reservation.js';

export { RESERVATION_STATUSES } from '#modules/reservations/domain/reservation.js';

export interface MarkNoShowCommand {
  readonly restaurantId: string;
  readonly reservationId: string;
}

export interface MarkNoShowResult {
  readonly reservationId: string;
  readonly status: ReservationStatus;
}
