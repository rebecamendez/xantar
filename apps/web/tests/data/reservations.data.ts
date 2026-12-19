import {
  getCancelReservationMockHandler,
  getCancelReservationMockHandler409,
  getCancelReservationMockHandler422,
  getCheckAvailabilityMockHandler,
  getCreateReservationMockHandler,
  getCreateReservationMockHandler401,
  getCreateReservationMockHandler409,
  getListMyReservationsMockHandler,
  getListMyReservationsMockHandler401,
} from '../../src/shared/api/generated/endpoints/reservations/reservations.msw';
import type {
  CreateReservationResponse,
  MyReservation,
  ProblemDetailsResponse,
} from '../../src/shared/api/generated/models';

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

// The customer's own reservations, for the screen that lists and cancels them.

const CASA_XANTAR_ID = '01900000-0000-7000-8000-000000000001';

/** An active dinner far in the future, so it is always upcoming and always within the cancellation window. */
export const UPCOMING_DINNER: MyReservation = {
  id: '01900000-0000-7000-8000-000000000a01',
  restaurantId: CASA_XANTAR_ID,
  restaurantName: 'Casa Xantar',
  date: SATURDAY,
  time: '21:00',
  partySize: 2,
  status: 'confirmed',
  tableCode: 'T4',
  zone: 'dining_room',
};

/** A dinner long gone that was cancelled. */
export const PAST_CANCELLED_LUNCH: MyReservation = {
  id: '01900000-0000-7000-8000-000000000a02',
  restaurantId: CASA_XANTAR_ID,
  restaurantName: 'Casa Xantar',
  date: '2020-12-05',
  time: '14:00',
  partySize: 4,
  status: 'cancelled',
  tableCode: 'P2',
  zone: 'terrace',
};

export const CANCELLED_DINNER: MyReservation = { ...UPCOMING_DINNER, status: 'cancelled' };

export const TOO_LATE_TO_CANCEL: ProblemDetailsResponse = {
  status: 422,
  title: 'Unprocessable Entity',
  type: 'urn:xantar:problem:reservation.too_late_to_cancel',
  code: 'reservation.too_late_to_cancel',
};

export const NOT_CANCELLABLE: ProblemDetailsResponse = {
  status: 409,
  title: 'Conflict',
  type: 'urn:xantar:problem:reservation.not_cancellable',
  code: 'reservation.not_cancellable',
};

export const MY_RESERVATIONS = getListMyReservationsMockHandler({
  reservations: [UPCOMING_DINNER, PAST_CANCELLED_LUNCH],
});
export const NO_RESERVATIONS = getListMyReservationsMockHandler({ reservations: [] });
export const LIST_SESSION_EXPIRED = getListMyReservationsMockHandler401(SESSION_NOT_VALID);
export const CANCEL_TOO_LATE = getCancelReservationMockHandler422(TOO_LATE_TO_CANCEL);
export const CANCEL_NOT_CANCELLABLE = getCancelReservationMockHandler409(NOT_CANCELLABLE);

/** The list as the API answers it: the dinner is active until it is cancelled, and cancelled after. */
export function reservationsThatCancel(): ReturnType<typeof getListMyReservationsMockHandler>[] {
  let cancelled = false;
  return [
    getListMyReservationsMockHandler(() => ({
      reservations: [cancelled ? CANCELLED_DINNER : UPCOMING_DINNER, PAST_CANCELLED_LUNCH],
    })),
    getCancelReservationMockHandler(() => {
      cancelled = true;
      return { id: UPCOMING_DINNER.id, status: 'cancelled' };
    }),
  ];
}
