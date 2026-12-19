import { describe, expect, it } from 'vitest';

import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { PrismaCustomerBuilder } from '#test/builders/prisma/customer.builder.js';
import { MISSING_ID, OTHER_RESTAURANT_ID } from '#test/builders/prisma/ids.js';
import { PrismaRestaurantBuilder } from '#test/builders/prisma/restaurant.builder.js';
import { PrismaShiftBuilder } from '#test/builders/prisma/shift.builder.js';
import { PrismaTableBuilder } from '#test/builders/prisma/table.builder.js';
import { prepareCancellableReservations, RESERVATION_IDS } from '#test/fixtures/cancellable-reservations.js';
import {
  ANA,
  CASA_XANTAR,
  CASA_XANTAR_SHIFT_TIMES,
  exampleTable,
  SATURDAY_DINNER,
  XOAN,
} from '#test/fixtures/casa-xantar.js';
import { MARKABLE_IDS, prepareMarkableReservations } from '#test/fixtures/markable-reservations.js';
import { MODIFIABLE_IDS, prepareModifiableReservations } from '#test/fixtures/modifiable-reservations.js';
import { userToken } from '#test/support/credentials.js';
import { expectProblem, useTestApp } from '#test/support/e2e.js';

// The clock is frozen on 2026-12-01; 2026-12-12 is a Saturday, and Madrid is on UTC+1 in December.

const restaurantId = CASA_XANTAR.id;
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const anaToken = userToken({
  sub: ANA.userId,
  customerId: ANA.id,
  memberships: [{ restaurantId, role: 'customer' }],
});

const staffToken = userToken({ sub: 'user-staff', memberships: [{ restaurantId, role: 'staff' }] });
const otherRestaurantStaffToken = userToken({
  sub: 'user-other-staff',
  memberships: [{ restaurantId: OTHER_RESTAURANT_ID, role: 'staff' }],
});

async function prepareScenario(prisma: PrismaService): Promise<void> {
  await new PrismaRestaurantBuilder(prisma).save();

  const shifts = CASA_XANTAR_SHIFT_TIMES.map((shift) => new PrismaShiftBuilder(prisma).save(shift));
  const tableCodes = ['T1', 'T3'];
  const tableSaves = tableCodes.map((code) => new PrismaTableBuilder(prisma).save(exampleTable(code)));
  const customerSaves = [new PrismaCustomerBuilder(prisma).save(), new PrismaCustomerBuilder(prisma).save(XOAN)];

  await Promise.all([...shifts, ...tableSaves, ...customerSaves]);
  await prepareCancellableReservations(prisma);
  await prepareMarkableReservations(prisma);
  await prepareModifiableReservations(prisma);
}

describe('ReservationsController over HTTP', () => {
  const api = useTestApp({ database: 'reservations', now: '2026-12-01T10:00:00Z', prepare: prepareScenario });

  function book(body: Record<string, unknown>, token = anaToken, restaurant: string = restaurantId): Promise<Response> {
    return api.post(`/restaurants/${restaurant}/reservations`, body, { token });
  }

  const saturdayDinner = {
    customerId: ANA.id,
    partySize: 2,
    date: SATURDAY_DINNER.date,
    time: SATURDAY_DINNER.time,
  };

  describe('create-reservation (POST /restaurants/:restaurantId/reservations)', () => {
    describe('given Casa Xantar with every table free', () => {
      describe('when a customer books for themselves', () => {
        it('should book the smallest free table (201 Created)', async () => {
          const response = await book(saturdayDinner);

          expect(response.status).toBe(201);
          expect(await response.json()).toStrictEqual({
            id: expect.stringMatching(UUID_V7) as unknown,
            tableCode: 'T1',
            status: 'confirmed',
            date: SATURDAY_DINNER.date,
            time: SATURDAY_DINNER.time,
            timeZone: CASA_XANTAR.timeZone,
            startsAt: SATURDAY_DINNER.startsAt,
            endsAt: SATURDAY_DINNER.endsAt,
          });
        });
      });

      describe('when a customer books and the request ends', () => {
        it('should write one wide event with who booked and the reservation (201 Created)', async () => {
          api.logs.clear();

          const response = await book({ ...saturdayDinner, date: '2026-12-26' });

          const { id } = (await response.json()) as { id: string };
          expect(api.logs.wideEvents()).toMatchObject([
            {
              level: 'info',
              msg: 'Book a table',
              outcome: 'ok',
              actorKind: 'user',
              actorId: ANA.userId,
              reservationId: id,
              customerId: ANA.id,
              partySize: 2,
              reservationDate: '2026-12-26',
              'http.route': '/restaurants/:restaurantId/reservations',
              'http.response.status_code': 201,
            },
          ]);
        });
      });

      describe('when a service account books on behalf of a customer', () => {
        it('should book it (201 Created)', async () => {
          const response = await book(
            { ...saturdayDinner, customerId: XOAN.id, date: '2026-12-19' },
            api.serviceAccountKey,
          );

          expect(response.status).toBe(201);
        });
      });

      describe('when a customer with no role in this restaurant books for themselves', () => {
        it('should book it (201 Created)', async () => {
          const newcomerToken = userToken({
            sub: ANA.userId,
            customerId: ANA.id,
            memberships: [{ restaurantId: OTHER_RESTAURANT_ID, role: 'manager' }],
          });

          const response = await book(saturdayDinner, newcomerToken);

          expect(response.status).toBe(201);
        });
      });

      describe('when a user with no customer record books', () => {
        it('should refuse it (403 Forbidden, reservation.not_yours)', async () => {
          const strangerToken = userToken({ sub: 'user-stranger' });

          const response = await book(saturdayDinner, strangerToken);

          expect(response.status).toBe(403);
          expect(await response.json()).toMatchObject({ code: 'reservation.not_yours' });
        });
      });

      describe('when the requested time is outside every open shift', () => {
        it('should refuse it (422 Unprocessable Content)', async () => {
          const response = await book({ ...saturdayDinner, time: '18:00' });

          await expectProblem(response, 422, 'reservation.outside_open_shift');
        });

        it('should write the wide event with the rule and what was asked (422 Unprocessable Content)', async () => {
          api.logs.clear();

          await book({ ...saturdayDinner, time: '18:00' });

          expect(api.logs.wideEvents()).toMatchObject([
            {
              level: 'warn',
              outcome: 'refused',
              'error.type': 'reservation.outside_open_shift',
              partySize: 2,
              reservationTime: '18:00',
            },
          ]);
        });
      });

      describe('when the restaurant does not exist', () => {
        it('should report it (404 Not Found)', async () => {
          const response = await book(saturdayDinner, api.serviceAccountKey, MISSING_ID);

          await expectProblem(response, 404, 'reservation.restaurant_not_found');
        });
      });

      describe('when the input is invalid', () => {
        it('should list what is wrong (400 Bad Request)', async () => {
          const response = await book({ ...saturdayDinner, partySize: 0, time: '9pm' });

          expect(response.status).toBe(400);
          expect(await response.json()).toMatchObject({
            errors: expect.arrayContaining([
              'partySize: Too small: expected number to be >=1',
              'time: must be HH:mm',
            ]) as unknown,
          });
        });
      });
    });

    describe('given every dining room table that fits the party is taken', () => {
      describe('when another party of 4 books the dining room', () => {
        it('should report a conflict (409 Conflict)', async () => {
          const family = { ...saturdayDinner, date: '2027-01-02', partySize: 4, zone: 'dining_room' };
          await book(family);

          const response = await book(family);

          await expectProblem(response, 409, 'reservation.no_table_available');
        });
      });
    });
  });

  function checkAvailability(
    params: Record<string, string>,
    token = anaToken,
    restaurant: string = restaurantId,
  ): Promise<Response> {
    return api.get(`/restaurants/${restaurant}/availability?${new URLSearchParams(params).toString()}`, { token });
  }

  const freeSaturday = '2027-01-09';
  const saturdayDinnerForTwo = { partySize: '2', date: freeSaturday, time: SATURDAY_DINNER.time };

  describe('check-availability (GET /restaurants/:restaurantId/availability)', () => {
    describe('given Casa Xantar with every table free', () => {
      describe('when a customer checks availability', () => {
        it('should answer yes (200 OK)', async () => {
          const response = await checkAvailability(saturdayDinnerForTwo);

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({ available: true });
        });
      });

      describe('when a service account checks availability', () => {
        it('should answer it (200 OK)', async () => {
          const response = await checkAvailability(saturdayDinnerForTwo, api.serviceAccountKey);

          expect(response.status).toBe(200);
        });
      });

      describe('when the time is outside every open shift', () => {
        it('should answer no, with the reason (200 OK)', async () => {
          const response = await checkAvailability({ ...saturdayDinnerForTwo, time: '18:00' });

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({ available: false, reason: 'reservation.outside_open_shift' });
        });

        it('should write the wide event with what was asked and the answer (200 OK)', async () => {
          api.logs.clear();

          await checkAvailability({ ...saturdayDinnerForTwo, time: '18:00' });

          expect(api.logs.wideEvents()).toMatchObject([
            {
              level: 'info',
              msg: 'Check availability',
              outcome: 'ok',
              actorKind: 'user',
              actorId: ANA.userId,
              partySize: 2,
              reservationDate: freeSaturday,
              reservationTime: '18:00',
              available: false,
              unavailableReason: 'reservation.outside_open_shift',
              'http.route': '/restaurants/:restaurantId/availability',
              'http.response.status_code': 200,
            },
          ]);
        });
      });

      describe('when the date does not exist', () => {
        it('should refuse the question (422 Unprocessable Content)', async () => {
          const response = await checkAvailability({ ...saturdayDinnerForTwo, date: '2026-02-30' });

          await expectProblem(response, 422, 'reservation.invalid_time');
        });
      });

      describe('when the restaurant does not exist', () => {
        it('should report it (404 Not Found)', async () => {
          const response = await checkAvailability(saturdayDinnerForTwo, anaToken, MISSING_ID);

          await expectProblem(response, 404, 'reservation.restaurant_not_found');
        });
      });

      describe('when the input is invalid', () => {
        it('should list what is wrong (400 Bad Request)', async () => {
          const response = await checkAvailability({ ...saturdayDinnerForTwo, partySize: '0', time: '9pm' });

          expect(response.status).toBe(400);
          expect(await response.json()).toMatchObject({
            errors: expect.arrayContaining([
              'partySize: Too small: expected number to be >=1',
              'time: must be HH:mm',
            ]) as unknown,
          });
        });

        it('should refuse a reservation id that is not a UUID (400 Bad Request)', async () => {
          const response = await checkAvailability({ ...saturdayDinnerForTwo, ignoreReservationId: 'not-an-id' });

          expect(response.status).toBe(400);
        });
      });

      describe('when a reservation to leave out is named', () => {
        it('should accept it (200 OK)', async () => {
          const response = await checkAvailability({
            ...saturdayDinnerForTwo,
            ignoreReservationId: RESERVATION_IDS.far,
          });

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({ available: true });
        });
      });
    });
  });

  describe('cancel-reservation (POST /restaurants/:restaurantId/reservations/:reservationId/cancel)', () => {
    function cancel(reservationId: string, token = anaToken, restaurant: string = restaurantId): Promise<Response> {
      return api.post(`/restaurants/${restaurant}/reservations/${reservationId}/cancel`, {}, { token });
    }

    describe('given a reservation of the customer that starts in two months', () => {
      describe('when the customer cancels it', () => {
        it('should cancel it (200 OK)', async () => {
          const response = await cancel(RESERVATION_IDS.far);

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({ id: RESERVATION_IDS.far, status: 'cancelled' });
        });

        it('should write the wide event with the reservation (200 OK)', async () => {
          api.logs.clear();

          await cancel(RESERVATION_IDS.farToo);

          expect(api.logs.wideEvents()).toMatchObject([
            {
              level: 'info',
              msg: 'Cancel a reservation',
              outcome: 'ok',
              actorKind: 'user',
              actorId: ANA.userId,
              reservationId: RESERVATION_IDS.farToo,
              'http.route': '/restaurants/:restaurantId/reservations/:reservationId/cancel',
              'http.response.status_code': 200,
            },
          ]);
        });
      });

      describe('when the customer cancels it twice', () => {
        it('should refuse the second time (409 Conflict, reservation.not_cancellable)', async () => {
          const response = await cancel(RESERVATION_IDS.cancelled);

          await expectProblem(response, 409, 'reservation.not_cancellable');
        });
      });
    });

    describe('given a reservation that has already started', () => {
      describe('when its customer tries to cancel it', () => {
        it('should say it is too late (422 Unprocessable Content)', async () => {
          const response = await cancel(RESERVATION_IDS.soon);

          await expectProblem(response, 422, 'reservation.too_late_to_cancel');
        });
      });

      describe('when staff cancel it', () => {
        it('should cancel it (200 OK)', async () => {
          const response = await cancel(RESERVATION_IDS.soonForStaff, staffToken);

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({ id: RESERVATION_IDS.soonForStaff, status: 'cancelled' });
        });
      });
    });

    describe('given the reservation of another customer, or one that does not exist', () => {
      describe('when a customer tries to cancel it', () => {
        it('should answer the same: not found (404 Not Found)', async () => {
          const others = await cancel(RESERVATION_IDS.xoans);
          const missing = await cancel(MISSING_ID);

          await expectProblem(others, 404, 'reservation.not_found');
          await expectProblem(missing, 404, 'reservation.not_found');
        });
      });

      describe('when the reservation is of another restaurant', () => {
        it('should answer not found too (404 Not Found)', async () => {
          const response = await cancel(RESERVATION_IDS.xoans, staffToken, OTHER_RESTAURANT_ID);

          expect(response.status).toBe(404);
        });
      });
    });

    describe('given a service account', () => {
      describe('when it cancels a reservation', () => {
        it('should cancel it (200 OK)', async () => {
          const response = await cancel(RESERVATION_IDS.xoans, api.serviceAccountKey);

          expect(response.status).toBe(200);
        });
      });
    });

    describe('when the reservation id is not a UUID', () => {
      it('should refuse it (400 Bad Request)', async () => {
        const response = await cancel('not-a-uuid');

        expect(response.status).toBe(400);
      });
    });
  });
  describe('list-day-reservations (GET /restaurants/:restaurantId/reservations)', () => {
    function listDay(date: string, token = staffToken, restaurant: string = restaurantId): Promise<Response> {
      return api.request('GET', `/restaurants/${restaurant}/reservations?date=${date}`, { token });
    }

    describe('given a cancelled reservation of Ana on 5 February 2027', () => {
      describe('when staff list that day', () => {
        it('should answer it with who booked, in the local time (200 OK)', async () => {
          const response = await listDay('2027-02-05');

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({
            date: '2027-02-05',
            noShowThreshold: 3,
            reservations: [
              {
                id: RESERVATION_IDS.cancelled,
                time: '21:00',
                partySize: 2,
                status: 'cancelled',
                tableCode: 'T1',
                zone: 'dining_room',
                customerName: ANA.name,
                customerPhone: ANA.phone,
                customerNoShowCount: 0,
              },
            ],
          });
        });
      });

      describe('when staff list a day with no reservations', () => {
        it('should answer an empty list (200 OK)', async () => {
          const response = await listDay('2027-03-01');

          expect(response.status).toBe(200);
          expect(await response.json()).toMatchObject({ reservations: [] });
        });
      });
    });

    describe('given a customer or a service account', () => {
      describe('when they list a day', () => {
        it('should refuse them (403 Forbidden)', async () => {
          await expectProblem(await listDay('2027-02-05', anaToken), 403, 'auth.forbidden');
          await expectProblem(await listDay('2027-02-05', api.serviceAccountKey), 403, 'auth.forbidden');
        });
      });
    });

    describe('given a staff member of another restaurant', () => {
      describe('when they list a day here', () => {
        it('should refuse them (403 Forbidden)', async () => {
          await expectProblem(await listDay('2027-02-05', otherRestaurantStaffToken), 403, 'auth.forbidden');
        });
      });
    });

    describe('given a restaurant that does not exist', () => {
      describe('when its staff list a day', () => {
        it('should answer not found (404 Not Found)', async () => {
          const missingStaff = userToken({
            sub: 'user-staff',
            memberships: [{ restaurantId: MISSING_ID, role: 'staff' }],
          });

          await expectProblem(
            await listDay('2027-02-05', missingStaff, MISSING_ID),
            404,
            'reservation.restaurant_not_found',
          );
        });
      });
    });

    describe('given a date that is malformed or not on the calendar', () => {
      describe('when staff list it', () => {
        it('should refuse a malformed one (400 Bad Request)', async () => {
          expect((await listDay('tomorrow')).status).toBe(400);
        });

        it('should refuse an impossible one (422 Unprocessable Content)', async () => {
          await expectProblem(await listDay('2027-02-31'), 422, 'reservation.invalid_time');
        });
      });
    });
  });

  describe('modify-reservation (PATCH /restaurants/:restaurantId/reservations/:reservationId)', () => {
    function modify(reservationId: string, body: Record<string, unknown>, token = anaToken): Promise<Response> {
      return api.request('PATCH', `/restaurants/${restaurantId}/reservations/${reservationId}`, { body, token });
    }

    describe('given a reservation of the customer that starts in two months', () => {
      describe('when the customer changes its time and party size', () => {
        it('should change it (200 OK)', async () => {
          const response = await modify(MODIFIABLE_IDS.mine, { partySize: 3, time: '21:30' });

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({
            id: MODIFIABLE_IDS.mine,
            tableCode: 'T3',
            status: 'confirmed',
            date: '2027-03-02',
            time: '21:30',
            timeZone: 'Europe/Madrid',
            startsAt: '2027-03-02T20:30:00Z',
            endsAt: '2027-03-02T22:00:00Z',
          });
        });
      });

      describe('when the time is not HH:mm', () => {
        it('should refuse it (400 Bad Request)', async () => {
          const response = await modify(MODIFIABLE_IDS.mine, { partySize: 2, time: '9pm' });

          expect(response.status).toBe(400);
        });
      });
    });

    describe('given the reservation of another customer', () => {
      describe('when a customer tries to change it', () => {
        it('should answer not found (404 Not Found, reservation.not_found)', async () => {
          const response = await modify(MODIFIABLE_IDS.xoans, { partySize: 2, time: '21:30' });

          await expectProblem(response, 404, 'reservation.not_found');
        });
      });
    });

    describe('given a reservation that is cancelled', () => {
      describe('when its customer tries to change it', () => {
        it('should refuse it (409 Conflict, reservation.not_modifiable)', async () => {
          const response = await modify(MODIFIABLE_IDS.cancelled, { partySize: 2, time: '21:30' });

          await expectProblem(response, 409, 'reservation.not_modifiable');
        });
      });
    });

    describe('given a reservation that has already started', () => {
      describe('when its customer tries to change it', () => {
        it('should say it is too late (422 Unprocessable Content, reservation.too_late_to_modify)', async () => {
          const response = await modify(MODIFIABLE_IDS.soon, { partySize: 2, time: '13:30' });

          await expectProblem(response, 422, 'reservation.too_late_to_modify');
        });
      });

      describe('when staff change it', () => {
        it('should change it (200 OK)', async () => {
          const response = await modify(MODIFIABLE_IDS.soonForStaff, { partySize: 2, time: '13:30' }, staffToken);

          expect(response.status).toBe(200);
        });
      });
    });

    describe('when a service account calls it', () => {
      it('should refuse it (403 Forbidden)', async () => {
        const response = await modify(MODIFIABLE_IDS.mine, { partySize: 2, time: '21:30' }, api.serviceAccountKey);

        await expectProblem(response, 403, 'auth.forbidden');
      });
    });
  });

  describe('mark-no-show (POST /restaurants/:restaurantId/reservations/:reservationId/no-show)', () => {
    function markNoShow(
      reservationId: string,
      token = staffToken,
      restaurant: string = restaurantId,
    ): Promise<Response> {
      return api.post(`/restaurants/${restaurant}/reservations/${reservationId}/no-show`, {}, { token });
    }

    describe('given a confirmed reservation that has started', () => {
      describe('when staff mark it as a no-show', () => {
        it('should mark it (200 OK)', async () => {
          const response = await markNoShow(MARKABLE_IDS.started);

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({ id: MARKABLE_IDS.started, status: 'no_show' });
        });

        it('should write the wide event with the reservation (200 OK)', async () => {
          api.logs.clear();

          await markNoShow(MARKABLE_IDS.startedToo);

          expect(api.logs.wideEvents()).toMatchObject([
            {
              level: 'info',
              msg: 'Mark a no-show',
              outcome: 'ok',
              actorKind: 'user',
              actorId: 'user-staff',
              reservationId: MARKABLE_IDS.startedToo,
              'http.route': '/restaurants/:restaurantId/reservations/:reservationId/no-show',
              'http.response.status_code': 200,
            },
          ]);
        });
      });

      describe('when staff mark it twice', () => {
        it('should refuse the second time (409 Conflict)', async () => {
          const response = await markNoShow(MARKABLE_IDS.noShow);

          await expectProblem(response, 409, 'reservation.not_markable_as_no_show');
        });
      });
    });

    describe('given a reservation that has not started', () => {
      describe('when staff try to mark it', () => {
        it('should say it is too early (422 Unprocessable Content)', async () => {
          const response = await markNoShow(RESERVATION_IDS.soon);

          await expectProblem(response, 422, 'reservation.not_started');
        });
      });
    });

    describe('given a reservation that does not exist in the restaurant', () => {
      describe('when staff of that restaurant try to mark it', () => {
        it('should answer not found (404 Not Found)', async () => {
          const response = await markNoShow(MISSING_ID);

          await expectProblem(response, 404, 'reservation.not_found');
        });
      });

      describe('when staff of another restaurant try to mark it', () => {
        it('should answer the same: not found (404 Not Found)', async () => {
          const response = await markNoShow(MARKABLE_IDS.startedAgain, otherRestaurantStaffToken, OTHER_RESTAURANT_ID);

          await expectProblem(response, 404, 'reservation.not_found');
        });
      });
    });

    describe('given a customer or a service account', () => {
      describe('when they try to mark a no-show', () => {
        it('should refuse them (403 Forbidden)', async () => {
          await expectProblem(await markNoShow(MARKABLE_IDS.startedAgain, anaToken), 403, 'auth.forbidden');
          await expectProblem(
            await markNoShow(MARKABLE_IDS.startedAgain, api.serviceAccountKey),
            403,
            'auth.forbidden',
          );
        });
      });
    });

    describe('when the reservation id is not a UUID', () => {
      it('should refuse it (400 Bad Request)', async () => {
        const response = await markNoShow('not-a-uuid');

        expect(response.status).toBe(400);
      });
    });
  });

  describe('list-my-reservations (GET /reservations)', () => {
    describe('given a customer with reservations', () => {
      describe('when they list them', () => {
        it('should answer only their own, with the restaurant and the table (200 OK)', async () => {
          const response = await api.request('GET', '/reservations', { token: anaToken });

          expect(response.status).toBe(200);
          const body = (await response.json()) as { reservations: { id: string }[] };
          const ids = body.reservations.map((reservation) => reservation.id);
          expect(ids).toContain(RESERVATION_IDS.soon);
          expect(ids).not.toContain(RESERVATION_IDS.xoans);
          expect(body.reservations.find((reservation) => reservation.id === RESERVATION_IDS.soon)).toStrictEqual({
            id: RESERVATION_IDS.soon,
            restaurantId,
            restaurantName: CASA_XANTAR.name,
            date: '2026-12-01',
            time: '12:00',
            partySize: 2,
            status: 'confirmed',
            tableCode: 'T1',
            zone: 'dining_room',
          });
        });
      });
    });

    describe('given a customer with several upcoming reservations', () => {
      describe('when they ask for pages of one', () => {
        it('should answer one at a time, each with the cursor of the next (200 OK)', async () => {
          const first = await api.request('GET', '/reservations?limit=1', { token: anaToken });
          const firstBody = (await first.json()) as { reservations: { id: string }[]; nextCursor: string | null };
          const second = await api.request(
            'GET',
            `/reservations?limit=1&cursor=${encodeURIComponent(firstBody.nextCursor ?? '')}`,
            { token: anaToken },
          );
          const secondBody = (await second.json()) as { reservations: { id: string }[]; nextCursor: string | null };

          expect(first.status).toBe(200);
          expect(firstBody.reservations).toHaveLength(1);
          expect(firstBody.nextCursor).toStrictEqual(expect.any(String));
          expect(second.status).toBe(200);
          expect(secondBody.reservations).toHaveLength(1);
          expect(secondBody.reservations[0]?.id).not.toBe(firstBody.reservations[0]?.id);
        });
      });

      describe('when they ask for the past ones', () => {
        it('should answer only reservations before now (200 OK)', async () => {
          const response = await api.request('GET', '/reservations?when=past', { token: anaToken });

          const body = (await response.json()) as { reservations: { date: string; time: string }[] };
          expect(response.status).toBe(200);
          expect(body.reservations.length).toBeGreaterThan(0);
          expect(body.reservations.every(({ date, time }) => `${date}T${time}` < '2026-12-01T11:00')).toBe(true);
        });
      });

      describe('when they send a cursor that is not one', () => {
        it('should refuse it (400 Bad Request, pagination.invalid_cursor)', async () => {
          const response = await api.request('GET', '/reservations?cursor=not-a-cursor', { token: anaToken });

          await expectProblem(response, 400, 'pagination.invalid_cursor');
        });
      });

      describe.each(['limit=0', 'limit=51', 'when=sometimes'])('when they ask for %s', (query) => {
        it('should refuse it (400 Bad Request)', async () => {
          const response = await api.request('GET', `/reservations?${query}`, { token: anaToken });

          expect(response.status).toBe(400);
        });
      });
    });

    describe('given a user without a customer record', () => {
      describe('when they list reservations', () => {
        it('should refuse them (403 Forbidden)', async () => {
          const response = await api.request('GET', '/reservations', { token: staffToken });

          expect(response.status).toBe(403);
        });
      });
    });

    describe('given no credentials', () => {
      describe('when someone lists reservations', () => {
        it('should refuse them (401 Unauthorized)', async () => {
          const response = await api.request('GET', '/reservations');

          expect(response.status).toBe(401);
        });
      });
    });
  });
});
