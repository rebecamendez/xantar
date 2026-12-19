import {
  getCancelReservationMockHandler,
  getCancelReservationMockHandler409,
  getCancelReservationMockHandler422,
  getCheckAvailabilityMockHandler,
  getCreateReservationMockHandler,
  getCreateReservationMockHandler401,
  getCreateReservationMockHandler409,
  getListDayReservationsMockHandler,
  getListMyReservationsMockHandler,
  getListMyReservationsMockHandler401,
  getMarkNoShowMockHandler,
  getMarkNoShowMockHandler409,
  getMarkNoShowMockHandler422,
  getModifyReservationMockHandler,
  getModifyReservationMockHandler409,
  getModifyReservationMockHandler422,
} from '../../src/shared/api/generated/endpoints/reservations/reservations.msw';
import type {
  CreateReservationResponse,
  DayReservation,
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

interface Listing {
  readonly upcoming: readonly (readonly MyReservation[])[];
  readonly past: readonly (readonly MyReservation[])[];
}

/** The list as the API pages it: `when` picks the side, and the cursor is the index of the next page. */
export function reservationsListed(
  listing: Listing | (() => Listing),
  failSecondPageOnce = false,
): ReturnType<typeof getListMyReservationsMockHandler> {
  let failed = !failSecondPageOnce;
  return getListMyReservationsMockHandler(({ request }) => {
    const url = new URL(request.url);
    const pages = (typeof listing === 'function' ? listing() : listing)[
      url.searchParams.get('when') === 'past' ? 'past' : 'upcoming'
    ];
    const cursor = url.searchParams.get('cursor');
    if (cursor && !failed) {
      failed = true;
      throw new Error('The second page is not available');
    }
    const index = cursor ? Number(cursor) : 0;
    return { reservations: [...(pages[index] ?? [])], nextCursor: index + 1 < pages.length ? String(index + 1) : null };
  });
}

const LATER_DINNERS: readonly MyReservation[] = [1, 2, 3, 4].map((n) => ({
  ...UPCOMING_DINNER,
  id: `01900000-0000-7000-8000-000000000b0${String(n)}`,
  date: `2030-07-0${String(n)}`,
}));

const OLDER_LUNCHES: readonly MyReservation[] = [1, 2, 3].map((n) => ({
  ...PAST_CANCELLED_LUNCH,
  id: `01900000-0000-7000-8000-000000000c0${String(n)}`,
  date: `2020-11-0${String(n)}`,
}));

export const MY_RESERVATIONS = reservationsListed({ upcoming: [[UPCOMING_DINNER]], past: [[PAST_CANCELLED_LUNCH]] });
export const NO_RESERVATIONS = reservationsListed({ upcoming: [], past: [] });
/** Four upcoming ones in two pages and three past ones in two pages. */
export const MANY_RESERVATIONS = reservationsListed({
  upcoming: [LATER_DINNERS.slice(0, 2), LATER_DINNERS.slice(2)],
  past: [OLDER_LUNCHES.slice(0, 2), OLDER_LUNCHES.slice(2)],
});
/** Like MANY_RESERVATIONS, but the first request for the second upcoming page fails. */
export const SECOND_PAGE_FAILS_ONCE = reservationsListed(
  { upcoming: [LATER_DINNERS.slice(0, 2), LATER_DINNERS.slice(2)], past: [] },
  true,
);
export const LIST_SESSION_EXPIRED = getListMyReservationsMockHandler401(SESSION_NOT_VALID);
export const CANCEL_TOO_LATE = getCancelReservationMockHandler422(TOO_LATE_TO_CANCEL);
export const CANCEL_NOT_CANCELLABLE = getCancelReservationMockHandler409(NOT_CANCELLABLE);

/** The list as the API answers it: the dinner is active until it is cancelled, and cancelled after. */
export function reservationsThatCancel(): ReturnType<typeof getListMyReservationsMockHandler>[] {
  let cancelled = false;
  return [
    reservationsListed(() => ({
      upcoming: [[cancelled ? CANCELLED_DINNER : UPCOMING_DINNER]],
      past: [[PAST_CANCELLED_LUNCH]],
    })),
    getCancelReservationMockHandler(() => {
      cancelled = true;
      return { id: UPCOMING_DINNER.id, status: 'cancelled' };
    }),
  ];
}

/** The dinner as it is after changing it to 21:30 for 4: another table, with the same day and zone. */
export const CHANGED_DINNER: MyReservation = { ...UPCOMING_DINNER, time: '21:30', partySize: 4, tableCode: 'T6' };

export const TOO_LATE_TO_MODIFY: ProblemDetailsResponse = {
  status: 422,
  title: 'Unprocessable Entity',
  type: 'urn:xantar:problem:reservation.too_late_to_modify',
  code: 'reservation.too_late_to_modify',
};

/** A table is free for the dinner's party except at 21:15, and nothing seats more than 3 people. */
export const CHANGE_OPTIONS = getCheckAvailabilityMockHandler(({ request }) => {
  const params = new URL(request.url).searchParams;
  const fits = params.get('time') !== '21:15' && Number(params.get('partySize')) <= 3;
  return fits ? { available: true } : { available: false, reason: 'reservation.no_table_available' };
});
/** Every time is free, whatever the party size. */
export const CHANGE_OPTIONS_ALL_FREE = getCheckAvailabilityMockHandler({ available: true });
export const CHANGE_SAVES = getModifyReservationMockHandler();
export const CHANGE_TOO_LATE = getModifyReservationMockHandler422(TOO_LATE_TO_MODIFY);
/** A refusal with no `code`, so the screen cannot say why: the generic failure. */
export const CHANGE_FAILS = getModifyReservationMockHandler409({ status: 409, title: 'Conflict', type: 'about:blank' });

/** The list as the API answers it: the dinner as booked until it is changed, and as changed after. */
export function reservationsThatChange(): ReturnType<typeof getListMyReservationsMockHandler>[] {
  let changed = false;
  return [
    reservationsListed(() => ({ upcoming: [[changed ? CHANGED_DINNER : UPCOMING_DINNER]], past: [] })),
    CHANGE_OPTIONS_ALL_FREE,
    getModifyReservationMockHandler(() => {
      changed = true;
      return {
        id: CHANGED_DINNER.id,
        tableCode: CHANGED_DINNER.tableCode,
        status: 'confirmed',
        date: CHANGED_DINNER.date,
        time: CHANGED_DINNER.time,
        timeZone: 'Europe/Madrid',
        startsAt: '2030-06-15T19:30:00Z',
        endsAt: '2030-06-15T21:30:00Z',
      };
    }),
  ];
}

export const STAFF_DAY = '2030-06-15';

export const STAFF_NOW = new Date('2030-06-15T13:25:00');

export const STARTED_LUNCH: DayReservation = {
  id: '01900000-0000-7000-8000-000000000b01',
  time: '13:00',
  partySize: 2,
  status: 'confirmed',
  tableCode: 'T4',
  zone: 'terrace',
  customerName: 'Ana García',
  customerPhone: '+34600000101',
  customerNoShowCount: 1,
};

export const LATER_DINNER: DayReservation = {
  ...STARTED_LUNCH,
  id: '01900000-0000-7000-8000-000000000b02',
  time: '21:00',
  partySize: 6,
  tableCode: 'T12',
  zone: 'dining_room',
  customerName: 'Xoán Pérez',
  customerPhone: '+34600000102',
  customerNoShowCount: 0,
};

export const CANCELLED_BRUNCH: DayReservation = {
  ...STARTED_LUNCH,
  id: '01900000-0000-7000-8000-000000000b03',
  time: '11:00',
  status: 'cancelled',
};

export const NO_SHOW_BREAKFAST: DayReservation = {
  ...STARTED_LUNCH,
  id: '01900000-0000-7000-8000-000000000b04',
  time: '09:00',
  status: 'no_show',
  customerNoShowCount: 2,
};

const NO_SHOW_THRESHOLD = 3;

export const DAY_RESERVATIONS = getListDayReservationsMockHandler({
  date: STAFF_DAY,
  noShowThreshold: NO_SHOW_THRESHOLD,
  reservations: [NO_SHOW_BREAKFAST, CANCELLED_BRUNCH, STARTED_LUNCH, LATER_DINNER],
});
export const NO_DAY_RESERVATIONS = getListDayReservationsMockHandler({
  date: STAFF_DAY,
  noShowThreshold: NO_SHOW_THRESHOLD,
  reservations: [],
});

export const TOO_EARLY_FOR_NO_SHOW: ProblemDetailsResponse = {
  status: 422,
  title: 'Unprocessable Entity',
  type: 'urn:xantar:problem:reservation.not_started',
  code: 'reservation.not_started',
};

export const NOT_MARKABLE: ProblemDetailsResponse = {
  status: 409,
  title: 'Conflict',
  type: 'urn:xantar:problem:reservation.not_markable_as_no_show',
  code: 'reservation.not_markable_as_no_show',
};

export const MARK_TOO_EARLY = getMarkNoShowMockHandler422(TOO_EARLY_FOR_NO_SHOW);
export const MARK_NOT_MARKABLE = getMarkNoShowMockHandler409(NOT_MARKABLE);

export function dayThatMarks(): ReturnType<typeof getListDayReservationsMockHandler>[] {
  let marked = false;
  return [
    getListDayReservationsMockHandler(() => ({
      date: STAFF_DAY,
      noShowThreshold: NO_SHOW_THRESHOLD,
      reservations: [
        marked ? { ...STARTED_LUNCH, status: 'no_show', customerNoShowCount: 2 } : STARTED_LUNCH,
        LATER_DINNER,
      ],
    })),
    getMarkNoShowMockHandler(() => {
      marked = true;
      return { id: STARTED_LUNCH.id, status: 'no_show' };
    }),
  ];
}
