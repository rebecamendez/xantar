import { describe, expect, it } from 'vitest';

import { PrismaCustomerBuilder } from '#test/builders/prisma/customer.builder.js';
import { MISSING_ID, OTHER_RESTAURANT_ID } from '#test/builders/prisma/ids.js';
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

import type { PrismaService } from '../../../../shared/infrastructure/postgres/prisma.service.js';

// The clock is frozen on 2026-12-01; 2026-12-12 is a Saturday, and Madrid is on UTC+1 in December.

const restaurantId = CASA_XANTAR.id;
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const anaToken = userToken({
  sub: ANA.userId,
  customerId: ANA.id,
  memberships: [{ restaurantId, role: 'customer' }],
});

async function prepareScenario(prisma: PrismaService): Promise<void> {
  await new PrismaRestaurantBuilder(prisma).save();

  const shifts = CASA_XANTAR_SHIFT_TIMES.map((shift) => new PrismaShiftBuilder(prisma).save(shift));
  const tableCodes = ['T1', 'T3'];
  const tableSaves = tableCodes.map((code) => new PrismaTableBuilder(prisma).save(exampleTable(code)));
  const customerSaves = [new PrismaCustomerBuilder(prisma).save(), new PrismaCustomerBuilder(prisma).save(XOAN)];

  await Promise.all([...shifts, ...tableSaves, ...customerSaves]);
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

  // A Saturday no test above books, so every table is free.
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
});
