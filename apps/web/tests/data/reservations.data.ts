import {
  getCheckAvailabilityMockHandler,
  getCreateReservationMockHandler,
  getCreateReservationMockHandler401,
  getCreateReservationMockHandler409,
} from '../../src/shared/api/generated/endpoints/reservations/reservations.msw';
import type { CreateReservationResponse, ProblemDetailsResponse } from '../../src/shared/api/generated/models';

// Complete answers, typed with the generated models: a field the API adds and requires fails the type check here.

/** The day the customer picks in the form, a Saturday. */
export const SATURDAY = '2030-06-15';

/** Saturday dinner at table T3 of Casa Xantar (Europe/Madrid, UTC+2 in June). */
export const SATURDAY_DINNER_AT_T3: CreateReservationResponse = {
  id: '01900000-0000-7000-8000-000000000201',
  status: 'confirmed',
  tableCode: 'T3',
  date: SATURDAY,
  time: '21:00',
  timeZone: 'Europe/Madrid',
  startsAt: '2030-06-15T19:00:00Z',
  endsAt: '2030-06-15T20:30:00Z',
};

export const NO_TABLE_AVAILABLE: ProblemDetailsResponse = {
  status: 409,
  title: 'Conflict',
  type: 'urn:xantar:problem:reservation.no_table_available',
  code: 'reservation.no_table_available',
};

export const SESSION_NOT_VALID: ProblemDetailsResponse = {
  status: 401,
  title: 'Unauthorized',
  type: 'urn:xantar:problem:auth.unauthenticated',
  code: 'auth.unauthenticated',
};

/** What the API answers when the table is booked, when no table is free, and when the token is refused. */
export const RESERVATION_CONFIRMED = getCreateReservationMockHandler(SATURDAY_DINNER_AT_T3);
export const NO_TABLE = getCreateReservationMockHandler409(NO_TABLE_AVAILABLE);
export const SESSION_EXPIRED = getCreateReservationMockHandler401(SESSION_NOT_VALID);

/** What the API answers when asked beforehand: a table is free, or the restaurant is closed then. */
export const TABLE_FREE = getCheckAvailabilityMockHandler({ available: true });
export const RESTAURANT_CLOSED = getCheckAvailabilityMockHandler({
  available: false,
  reason: 'reservation.outside_open_shift',
});
