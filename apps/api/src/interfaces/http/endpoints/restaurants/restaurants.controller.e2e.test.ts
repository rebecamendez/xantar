import { describe, expect, it } from 'vitest';

import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { PrismaCustomerBuilder } from '#test/builders/prisma/customer.builder.js';
import { MISSING_ID, OTHER_RESTAURANT_ID } from '#test/builders/prisma/ids.js';
import { PrismaReservationBuilder } from '#test/builders/prisma/reservation.builder.js';
import { PrismaRestaurantBuilder } from '#test/builders/prisma/restaurant.builder.js';
import { PrismaShiftBuilder } from '#test/builders/prisma/shift.builder.js';
import { PrismaTableBuilder } from '#test/builders/prisma/table.builder.js';
import { CASA_XANTAR, CASA_XANTAR_SHIFT_TIMES, exampleTable, LUNCH_SHIFT } from '#test/fixtures/casa-xantar.js';
import { userToken } from '#test/support/credentials.js';
import { expectProblem, useTestApp } from '#test/support/e2e.js';

const restaurantId = CASA_XANTAR.id;
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const managerToken = userToken({ sub: 'user-manager', memberships: [{ restaurantId, role: 'manager' }] });
const staffToken = userToken({ sub: 'user-staff', memberships: [{ restaurantId, role: 'staff' }] });
const otherRestaurantManagerToken = userToken({
  sub: 'user-other-manager',
  memberships: [{ restaurantId: OTHER_RESTAURANT_ID, role: 'manager' }],
});

// Casa Xantar opens Tuesday to Sunday, lunch and dinner. Monday is closed.
const MONDAY = 1;
const TUESDAY_LUNCH = CASA_XANTAR_SHIFT_TIMES[0];

// T1 has the Saturday dinner reservation to come; T2 has none.
const T1 = exampleTable('T1');
const T2 = exampleTable('T2');

async function prepareScenario(prisma: PrismaService): Promise<void> {
  await new PrismaRestaurantBuilder(prisma).save();
  await Promise.all(CASA_XANTAR_SHIFT_TIMES.map((shift) => new PrismaShiftBuilder(prisma).save(shift)));
  await Promise.all([new PrismaTableBuilder(prisma).save(T1), new PrismaTableBuilder(prisma).save(T2)]);
  await new PrismaCustomerBuilder(prisma).save();
  await new PrismaReservationBuilder(prisma).save();
}

describe('RestaurantsController over HTTP', () => {
  const api = useTestApp({ database: 'restaurants', now: '2026-12-01T10:00:00Z', prepare: prepareScenario });

  async function setupIds(): Promise<{ shifts: string[]; tables: string[] }> {
    const response = await api.get(`/restaurants/${restaurantId}`, { token: managerToken });
    const body = (await response.json()) as { shifts: { id: string }[]; tables: { id: string }[] };
    return { shifts: body.shifts.map(({ id }) => id), tables: body.tables.map(({ id }) => id) };
  }

  function addShift(
    body: Record<string, unknown>,
    token = managerToken,
    restaurant: string = restaurantId,
  ): Promise<Response> {
    return api.post(`/restaurants/${restaurant}/shifts`, body, { token });
  }

  function removeShift(shiftId: string, token = managerToken, restaurant: string = restaurantId): Promise<Response> {
    return api.request('DELETE', `/restaurants/${restaurant}/shifts/${shiftId}`, { token });
  }

  const mondayLunch = { weekday: MONDAY, ...LUNCH_SHIFT };

  describe('get-restaurant-setup (GET /restaurants/:restaurantId)', () => {
    describe('given Casa Xantar with its shifts and two tables', () => {
      describe('when its manager reads it', () => {
        it('should answer with the shifts and the tables (200 OK)', async () => {
          const response = await api.get(`/restaurants/${restaurantId}`, { token: managerToken });

          expect(response.status).toBe(200);
          const body = (await response.json()) as { name: string; shifts: unknown[]; tables: { code: string }[] };
          expect(body).toMatchObject({ id: restaurantId, name: CASA_XANTAR.name });
          expect(body.shifts).toHaveLength(CASA_XANTAR_SHIFT_TIMES.length);
          expect(body.tables.map((table) => table.code).sort()).toStrictEqual([T1.code, T2.code]);
        });
      });

      describe('when someone who is not its manager reads it', () => {
        it('should refuse them (403 Forbidden)', async () => {
          const response = await api.get(`/restaurants/${restaurantId}`, { token: staffToken });

          expect(response.status).toBe(403);
        });
      });
    });
  });

  describe('add-shift (POST /restaurants/:restaurantId/shifts)', () => {
    describe('given Casa Xantar closed on Mondays', () => {
      describe('when its manager adds a lunch shift on Monday', () => {
        it('should add it (201 Created)', async () => {
          const response = await addShift(mondayLunch);

          expect(response.status).toBe(201);
          const body = (await response.json()) as { id: string };
          expect(body).toStrictEqual({ id: expect.stringMatching(UUID_V7) as unknown, ...mondayLunch });
          expect((await setupIds()).shifts).toContain(body.id);
        });
      });
    });

    describe('given a shift on Tuesday from 13:00 to 16:00', () => {
      describe('when its manager adds one that overlaps it', () => {
        it('should refuse it (409 Conflict, shift.overlaps)', async () => {
          const response = await addShift({ weekday: 2, opensAt: '15:00', closesAt: '18:00' });

          await expectProblem(response, 409, 'shift.overlaps');
        });
      });

      describe('when its manager adds one that closes after midnight', () => {
        it('should refuse it (422 Unprocessable Content, shift.invalid_hours)', async () => {
          const response = await addShift({ weekday: MONDAY, opensAt: '22:00', closesAt: '01:00' });

          await expectProblem(response, 422, 'shift.invalid_hours');
        });
      });
    });

    describe('given a restaurant that does not exist', () => {
      describe('when its manager adds a shift', () => {
        it('should answer not found (404 Not Found)', async () => {
          const missingManager = userToken({
            sub: 'user-missing-manager',
            memberships: [{ restaurantId: MISSING_ID, role: 'manager' }],
          });

          const response = await addShift(mondayLunch, missingManager, MISSING_ID);

          await expectProblem(response, 404, 'restaurant.not_found');
        });
      });
    });

    describe('when the input is invalid', () => {
      it('should list what is wrong (400 Bad Request)', async () => {
        const response = await addShift({ weekday: 8, opensAt: '1pm', closesAt: '25:99' });

        expect(response.status).toBe(400);
        expect(await response.json()).toMatchObject({
          errors: expect.arrayContaining(['opensAt: must be HH:mm', 'closesAt: must be HH:mm']) as unknown,
        });
      });
    });

    describe('given someone who is not a manager of the restaurant', () => {
      describe('when they add a shift', () => {
        it.each([
          ['staff', staffToken],
          ['a manager of another restaurant', otherRestaurantManagerToken],
        ])('should refuse %s (403 Forbidden)', async (_who, token) => {
          const response = await addShift(mondayLunch, token);

          expect(response.status).toBe(403);
        });

        it('should refuse a caller with no token (401 Unauthorized)', async () => {
          const response = await api.post(`/restaurants/${restaurantId}/shifts`, mondayLunch);

          expect(response.status).toBe(401);
        });
      });
    });
  });

  describe('remove-shift (DELETE /restaurants/:restaurantId/shifts/:shiftId)', () => {
    describe('given the Tuesday lunch shift', () => {
      describe('when its manager removes it', () => {
        it('should remove it (200 OK)', async () => {
          const response = await removeShift(TUESDAY_LUNCH.id);

          expect(response.status).toBe(200);
          expect(await response.json()).toStrictEqual({ id: TUESDAY_LUNCH.id });
          expect((await setupIds()).shifts).not.toContain(TUESDAY_LUNCH.id);
        });

        it('should say it does not exist when asked again (404 Not Found, shift.not_found)', async () => {
          const response = await removeShift(TUESDAY_LUNCH.id);

          await expectProblem(response, 404, 'shift.not_found');
        });
      });
    });

    describe('given a shift of Casa Xantar', () => {
      const wednesdayLunch = CASA_XANTAR_SHIFT_TIMES[2];

      describe('when a manager of another restaurant tries to remove it', () => {
        it('should refuse them and keep the shift (403 Forbidden)', async () => {
          const response = await removeShift(wednesdayLunch.id, otherRestaurantManagerToken);

          expect(response.status).toBe(403);
          expect((await setupIds()).shifts).toContain(wednesdayLunch.id);
        });
      });

      describe('when its staff try to remove it', () => {
        it('should refuse them (403 Forbidden)', async () => {
          const response = await removeShift(wednesdayLunch.id, staffToken);

          expect(response.status).toBe(403);
        });
      });
    });
  });

  describe('tables', () => {
    const newTable = { code: 'P9', capacity: 4, zone: 'terrace' };

    function addTable(body: Record<string, unknown>, token = managerToken): Promise<Response> {
      return api.post(`/restaurants/${restaurantId}/tables`, body, { token });
    }

    function updateTable(tableId: string, body: Record<string, unknown>, token = managerToken): Promise<Response> {
      return api.request('PUT', `/restaurants/${restaurantId}/tables/${tableId}`, { token, body });
    }

    function removeTable(tableId: string, token = managerToken): Promise<Response> {
      return api.request('DELETE', `/restaurants/${restaurantId}/tables/${tableId}`, { token });
    }

    describe('add-table (POST /restaurants/:restaurantId/tables)', () => {
      describe('when the manager adds a new table', () => {
        it('should add it (201 Created)', async () => {
          const response = await addTable(newTable);

          expect(response.status).toBe(201);
          const body = (await response.json()) as { id: string };
          expect(body).toStrictEqual({ id: expect.stringMatching(UUID_V7) as unknown, ...newTable });
          expect((await setupIds()).tables).toContain(body.id);
        });
      });

      describe('given a table with the code T1', () => {
        describe('when the manager adds another one with that code', () => {
          it('should refuse it (409 Conflict, table.code_taken)', async () => {
            await expectProblem(await addTable({ ...newTable, code: 'T1' }), 409, 'table.code_taken');
          });
        });
      });

      describe('when the input is invalid', () => {
        it('should list what is wrong (400 Bad Request)', async () => {
          const response = await addTable({ code: '', capacity: 0, zone: 'garden' });

          expect(response.status).toBe(400);
        });

        it('should refuse a capacity the database cannot hold (400 Bad Request)', async () => {
          expect((await addTable({ ...newTable, capacity: 5_000_000_000 })).status).toBe(400);
        });
      });

      describe('given someone who is not a manager of the restaurant', () => {
        it.each([
          ['staff', staffToken],
          ['a manager of another restaurant', otherRestaurantManagerToken],
        ])('should refuse %s (403 Forbidden)', async (_who, token) => {
          expect((await addTable(newTable, token)).status).toBe(403);
        });
      });
    });

    describe('update-table (PUT /restaurants/:restaurantId/tables/:tableId)', () => {
      describe('given T2, with no reservations to come', () => {
        describe('when the manager changes its code, capacity and zone', () => {
          it('should change it (200 OK)', async () => {
            const response = await updateTable(T2.id, { code: 'B9', capacity: 1, zone: 'bar' });

            expect(response.status).toBe(200);
            expect(await response.json()).toStrictEqual({ id: T2.id, code: 'B9', capacity: 1, zone: 'bar' });
          });
        });
      });

      describe('given T1, with a party of 2 to come', () => {
        describe('when the manager lowers its capacity below that party', () => {
          it('should refuse it (409 Conflict, table.too_small_for_reservations)', async () => {
            const response = await updateTable(T1.id, { code: T1.code, capacity: 1, zone: T1.zone });

            await expectProblem(response, 409, 'table.too_small_for_reservations');
          });
        });
      });

      describe('given T1 and T2', () => {
        describe('when the manager gives T2 the code of T1', () => {
          it('should refuse it (409 Conflict, table.code_taken)', async () => {
            const response = await updateTable(T2.id, { code: 'T1', capacity: 2, zone: 'dining_room' });

            await expectProblem(response, 409, 'table.code_taken');
          });
        });
      });

      describe('given a table that does not exist', () => {
        it('should answer not found (404 Not Found, table.not_found)', async () => {
          const response = await updateTable(MISSING_ID, newTable);

          await expectProblem(response, 404, 'table.not_found');
        });
      });

      describe('given staff', () => {
        it('should refuse them (403 Forbidden)', async () => {
          expect((await updateTable(T2.id, newTable, staffToken)).status).toBe(403);
        });
      });
    });

    describe('remove-table (DELETE /restaurants/:restaurantId/tables/:tableId)', () => {
      describe('given T1, with a reservation to come', () => {
        describe('when the manager removes it', () => {
          it('should refuse it and keep the table (409 Conflict, table.has_upcoming_reservations)', async () => {
            await expectProblem(await removeTable(T1.id), 409, 'table.has_upcoming_reservations');
            expect((await setupIds()).tables).toContain(T1.id);
          });
        });
      });

      describe('given T2, with no reservations to come', () => {
        describe('when the manager removes it', () => {
          it('should remove it (200 OK)', async () => {
            const response = await removeTable(T2.id);

            expect(response.status).toBe(200);
            expect(await response.json()).toStrictEqual({ id: T2.id });
            expect((await setupIds()).tables).not.toContain(T2.id);
          });

          it('should say it does not exist when asked again (404 Not Found, table.not_found)', async () => {
            await expectProblem(await removeTable(T2.id), 404, 'table.not_found');
          });
        });
      });

      describe('given staff', () => {
        it('should refuse them (403 Forbidden)', async () => {
          expect((await removeTable(T2.id, staffToken)).status).toBe(403);
        });
      });
    });
  });
});
