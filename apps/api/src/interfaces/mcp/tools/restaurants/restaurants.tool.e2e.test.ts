import { describe, expect, it } from 'vitest';

import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { PrismaCustomerBuilder } from '#test/builders/prisma/customer.builder.js';
import { OTHER_RESTAURANT_ID } from '#test/builders/prisma/ids.js';
import { PrismaReservationBuilder } from '#test/builders/prisma/reservation.builder.js';
import { PrismaRestaurantBuilder } from '#test/builders/prisma/restaurant.builder.js';
import { PrismaShiftBuilder } from '#test/builders/prisma/shift.builder.js';
import { PrismaTableBuilder } from '#test/builders/prisma/table.builder.js';
import { CASA_XANTAR, CASA_XANTAR_SHIFT_TIMES, exampleTable, LUNCH_SHIFT } from '#test/fixtures/casa-xantar.js';
import { userToken } from '#test/support/credentials.js';
import { expectToolError, useTestApp } from '#test/support/e2e.js';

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

describe('RestaurantsTool over MCP', () => {
  const api = useTestApp({ database: 'restaurants-mcp', now: '2026-12-01T10:00:00Z', prepare: prepareScenario });

  const mondayLunch = { restaurantId, weekday: MONDAY, ...LUNCH_SHIFT };

  describe('get-restaurant-setup (get_restaurant_setup)', () => {
    describe('given Casa Xantar with its shifts and two tables', () => {
      describe('when its manager calls the tool', () => {
        it('should answer with the shifts and the tables (result)', async () => {
          const result = await api.callTool('get_restaurant_setup', { restaurantId }, { token: managerToken });

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toMatchObject({ id: restaurantId, name: CASA_XANTAR.name });
        });
      });

      describe('when someone who is not its manager calls it', () => {
        it('should refuse them (tool error auth.forbidden)', async () => {
          const result = await api.callTool('get_restaurant_setup', { restaurantId }, { token: staffToken });

          expectToolError(result, 'auth.forbidden');
        });
      });
    });
  });

  describe('add-shift (add_shift)', () => {
    describe('given Casa Xantar closed on Mondays', () => {
      describe('when its manager adds a lunch shift on Monday', () => {
        it('should add it (result)', async () => {
          const result = await api.callTool('add_shift', mondayLunch, { token: managerToken });

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({
            id: expect.stringMatching(UUID_V7) as unknown,
            weekday: MONDAY,
            ...LUNCH_SHIFT,
          });
        });
      });
    });

    describe('given a shift on Tuesday from 13:00 to 16:00', () => {
      describe('when its manager adds one that overlaps it', () => {
        it('should refuse it (tool error shift.overlaps)', async () => {
          const result = await api.callTool(
            'add_shift',
            { restaurantId, weekday: 2, opensAt: '15:00', closesAt: '18:00' },
            { token: managerToken },
          );

          expectToolError(result, 'shift.overlaps');
        });
      });

      describe('when its manager adds one that closes after midnight', () => {
        it('should refuse it (tool error shift.invalid_hours)', async () => {
          const result = await api.callTool(
            'add_shift',
            { restaurantId, weekday: MONDAY, opensAt: '22:00', closesAt: '01:00' },
            { token: managerToken },
          );

          expectToolError(result, 'shift.invalid_hours');
        });
      });
    });

    describe('given someone who is not a manager of the restaurant', () => {
      describe('when they add a shift', () => {
        it.each([
          ['staff', staffToken],
          ['a manager of another restaurant', otherRestaurantManagerToken],
        ])('should refuse %s (tool error auth.forbidden)', async (_who, token) => {
          const result = await api.callTool('add_shift', mondayLunch, { token });

          expectToolError(result, 'auth.forbidden');
        });
      });
    });
  });

  describe('remove-shift (remove_shift)', () => {
    describe('given the Tuesday lunch shift', () => {
      describe('when its manager removes it', () => {
        it('should remove it (result)', async () => {
          const result = await api.callTool(
            'remove_shift',
            { restaurantId, shiftId: TUESDAY_LUNCH.id },
            { token: managerToken },
          );

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({ id: TUESDAY_LUNCH.id });
        });

        it('should say it does not exist when asked again (tool error shift.not_found)', async () => {
          const result = await api.callTool(
            'remove_shift',
            { restaurantId, shiftId: TUESDAY_LUNCH.id },
            { token: managerToken },
          );

          expectToolError(result, 'shift.not_found');
        });
      });

      describe('when its staff try to remove another one', () => {
        it('should refuse them (tool error auth.forbidden)', async () => {
          const result = await api.callTool(
            'remove_shift',
            { restaurantId, shiftId: CASA_XANTAR_SHIFT_TIMES[2].id },
            { token: staffToken },
          );

          expectToolError(result, 'auth.forbidden');
        });
      });
    });
  });

  describe('tables', () => {
    const newTable = { restaurantId, code: 'P9', capacity: 4, zone: 'terrace' };

    describe('add-table (add_table)', () => {
      describe('when the manager adds a new table', () => {
        it('should add it (result)', async () => {
          const result = await api.callTool('add_table', newTable, { token: managerToken });

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({
            id: expect.stringMatching(UUID_V7) as unknown,
            code: 'P9',
            capacity: 4,
            zone: 'terrace',
          });
        });
      });

      describe('given a table with the code T1', () => {
        it('should refuse another with that code (tool error table.code_taken)', async () => {
          const result = await api.callTool('add_table', { ...newTable, code: 'T1' }, { token: managerToken });

          expectToolError(result, 'table.code_taken');
        });
      });

      describe('given staff', () => {
        it('should refuse them (tool error auth.forbidden)', async () => {
          const result = await api.callTool('add_table', newTable, { token: staffToken });

          expectToolError(result, 'auth.forbidden');
        });
      });
    });

    describe('update_table', () => {
      it('should change a table with no reservations to come (result)', async () => {
        const result = await api.callTool(
          'update_table',
          { restaurantId, tableId: T2.id, code: 'B9', capacity: 1, zone: 'bar' },
          { token: managerToken },
        );

        expect(result.structuredContent).toStrictEqual({ id: T2.id, code: 'B9', capacity: 1, zone: 'bar' });
      });

      it('should refuse a capacity below a party to come (tool error table.too_small_for_reservations)', async () => {
        const result = await api.callTool(
          'update_table',
          { restaurantId, tableId: T1.id, code: 'T1', capacity: 1, zone: 'dining_room' },
          { token: managerToken },
        );

        expectToolError(result, 'table.too_small_for_reservations');
      });
    });

    describe('remove_table', () => {
      it('should refuse a table with a reservation to come (tool error table.has_upcoming_reservations)', async () => {
        const result = await api.callTool('remove_table', { restaurantId, tableId: T1.id }, { token: managerToken });

        expectToolError(result, 'table.has_upcoming_reservations');
      });

      it('should remove a table with none (result)', async () => {
        const result = await api.callTool('remove_table', { restaurantId, tableId: T2.id }, { token: managerToken });

        expect(result.structuredContent).toStrictEqual({ id: T2.id });
      });
    });
  });
});
