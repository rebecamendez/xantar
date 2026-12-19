import { describe, expect, it } from 'vitest';

import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { PrismaCustomerBuilder } from '#test/builders/prisma/customer.builder.js';
import { MISSING_ID, OTHER_RESTAURANT_ID, testUuid } from '#test/builders/prisma/ids.js';
import { PrismaReservationBuilder } from '#test/builders/prisma/reservation.builder.js';
import { PrismaRestaurantBuilder } from '#test/builders/prisma/restaurant.builder.js';
import { PrismaShiftBuilder } from '#test/builders/prisma/shift.builder.js';
import { PrismaTableBuilder } from '#test/builders/prisma/table.builder.js';
import {
  ANA,
  CASA_XANTAR,
  CASA_XANTAR_SHIFT_TIMES,
  exampleTable,
  SATURDAY_DINNER,
  XOAN,
} from '#test/fixtures/casa-xantar.js';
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

// Reservations to cancel. Each test cancels its own, so no test depends on another.
const FAR = { ana: testUuid(301), anaToo: testUuid(302), anaMcp: testUuid(303), xoan: testUuid(304) };
const SOON = { anaTooLate: testUuid(311), staff: testUuid(312) };
const ALREADY_CANCELLED = testUuid(321);
const staffToken = userToken({ sub: 'user-staff', memberships: [{ restaurantId, role: 'staff' }] });

/** The clock is 2026-12-01T10:00Z: "soon" starts in an hour, "far" in two months. */
async function prepareReservations(prisma: PrismaService): Promise<void> {
  const at = (startsAt: string): { startsAt: Date; endsAt: Date } => ({
    startsAt: new Date(startsAt),
    endsAt: new Date(new Date(startsAt).getTime() + 90 * 60_000),
  });
  const table = (code: string): string => exampleTable(code).id;
  await Promise.all([
    new PrismaReservationBuilder(prisma).save({ id: FAR.ana, tableId: table('T1'), ...at('2027-02-01T20:00:00Z') }),
    new PrismaReservationBuilder(prisma).save({ id: FAR.anaToo, tableId: table('T1'), ...at('2027-02-02T20:00:00Z') }),
    new PrismaReservationBuilder(prisma).save({ id: FAR.anaMcp, tableId: table('T1'), ...at('2027-02-03T20:00:00Z') }),
    new PrismaReservationBuilder(prisma).save({
      id: FAR.xoan,
      tableId: table('T1'),
      customerId: XOAN.id,
      ...at('2027-02-04T20:00:00Z'),
    }),
    new PrismaReservationBuilder(prisma).save({
      id: SOON.anaTooLate,
      tableId: table('T1'),
      ...at('2026-12-01T11:00:00Z'),
    }),
    new PrismaReservationBuilder(prisma).save({ id: SOON.staff, tableId: table('T3'), ...at('2026-12-01T11:00:00Z') }),
    new PrismaReservationBuilder(prisma).save({
      id: ALREADY_CANCELLED,
      tableId: table('T1'),
      status: 'cancelled',
      ...at('2027-02-05T20:00:00Z'),
    }),
  ]);
}

async function prepareScenario(prisma: PrismaService): Promise<void> {
  await new PrismaRestaurantBuilder(prisma).save();

  const shifts = CASA_XANTAR_SHIFT_TIMES.map((shift) => new PrismaShiftBuilder(prisma).save(shift));
  const tableCodes = ['T1', 'T3'];
  const tableSaves = tableCodes.map((code) => new PrismaTableBuilder(prisma).save(exampleTable(code)));
  const customerSaves = [new PrismaCustomerBuilder(prisma).save(), new PrismaCustomerBuilder(prisma).save(XOAN)];

  await Promise.all([...shifts, ...tableSaves, ...customerSaves]);
  await prepareReservations(prisma);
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
          const response = await cancel(FAR.ana);

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({ id: FAR.ana, status: 'cancelled' });
        });

        it('should write the wide event with the reservation (200 OK)', async () => {
          api.logs.clear();

          await cancel(FAR.anaToo);

          expect(api.logs.wideEvents()).toMatchObject([
            {
              level: 'info',
              msg: 'Cancel a reservation',
              outcome: 'ok',
              actorKind: 'user',
              actorId: ANA.userId,
              reservationId: FAR.anaToo,
              'http.route': '/restaurants/:restaurantId/reservations/:reservationId/cancel',
              'http.response.status_code': 200,
            },
          ]);
        });
      });

      describe('when the customer cancels it twice', () => {
        it('should refuse the second time (409 Conflict, reservation.not_cancellable)', async () => {
          const response = await cancel(ALREADY_CANCELLED);

          await expectProblem(response, 409, 'reservation.not_cancellable');
        });
      });
    });

    describe('given a reservation that starts in an hour', () => {
      describe('when its customer tries to cancel it', () => {
        it('should say it is too late (422 Unprocessable Content)', async () => {
          const response = await cancel(SOON.anaTooLate);

          await expectProblem(response, 422, 'reservation.too_late_to_cancel');
        });
      });

      describe('when staff cancel it', () => {
        it('should cancel it (200 OK)', async () => {
          const response = await cancel(SOON.staff, staffToken);

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({ id: SOON.staff, status: 'cancelled' });
        });
      });
    });

    describe('given the reservation of another customer, or one that does not exist', () => {
      describe('when a customer tries to cancel it', () => {
        it('should answer the same: not found (404 Not Found)', async () => {
          const others = await cancel(FAR.xoan);
          const missing = await cancel(MISSING_ID);

          await expectProblem(others, 404, 'reservation.not_found');
          await expectProblem(missing, 404, 'reservation.not_found');
        });
      });

      describe('when the reservation is of another restaurant', () => {
        it('should answer not found too (404 Not Found)', async () => {
          const response = await cancel(FAR.xoan, staffToken, OTHER_RESTAURANT_ID);

          expect(response.status).toBe(404);
        });
      });
    });

    describe('given a service account', () => {
      describe('when it cancels a reservation', () => {
        it('should cancel it (200 OK)', async () => {
          const response = await cancel(FAR.xoan, api.serviceAccountKey);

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
});
