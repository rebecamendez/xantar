import type { CallToolResult } from '@modelcontextprotocol/client';
import { describe, expect, it } from 'vitest';

import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { PrismaCustomerBuilder } from '#test/builders/prisma/customer.builder.js';
import { testUuid } from '#test/builders/prisma/ids.js';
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
import { expectToolError, useTestApp } from '#test/support/e2e.js';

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
  const tableSaves = ['T1', 'T3'].map((code) => new PrismaTableBuilder(prisma).save(exampleTable(code)));
  const customerSaves = [new PrismaCustomerBuilder(prisma).save(), new PrismaCustomerBuilder(prisma).save(XOAN)];

  await Promise.all([...shifts, ...tableSaves, ...customerSaves]);
  await prepareReservations(prisma);
}

describe('ReservationsTool over MCP', () => {
  const api = useTestApp({ database: 'reservations-mcp', now: '2026-12-01T10:00:00Z', prepare: prepareScenario });

  const saturdayDinner = {
    restaurantId,
    customerId: ANA.id,
    partySize: 2,
    date: SATURDAY_DINNER.date,
    time: SATURDAY_DINNER.time,
  };

  function book(args: Record<string, unknown>, token = anaToken): Promise<CallToolResult> {
    return api.callTool('create_reservation', args, { token });
  }

  describe('create-reservation (create_reservation)', () => {
    describe('given Casa Xantar with every table free', () => {
      describe('when a customer books for themselves', () => {
        it('should book the smallest free table (result)', async () => {
          const result = await book(saturdayDinner);

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({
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

      describe('when a customer books and the call ends', () => {
        it('should write one wide event with who booked and the reservation (result)', async () => {
          api.logs.clear();

          const result = await book({ ...saturdayDinner, date: '2026-12-26' });

          const { id } = result.structuredContent as { id: string };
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
              'mcp.method.name': 'tools/call',
              'gen_ai.tool.name': 'create_reservation',
            },
          ]);
        });
      });

      describe('when a service account books on behalf of a customer', () => {
        it('should book it (result)', async () => {
          const result = await book(
            { ...saturdayDinner, customerId: XOAN.id, date: '2026-12-19' },
            api.serviceAccountKey,
          );

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toMatchObject({ status: 'confirmed' });
        });
      });

      describe('when the party is bigger than every table', () => {
        it('should refuse it (tool error reservation.party_too_large)', async () => {
          const result = await book({ ...saturdayDinner, partySize: 99 });

          expectToolError(result, 'reservation.party_too_large');
        });

        it('should write the wide event with the rule and the party size (tool error)', async () => {
          api.logs.clear();

          await book({ ...saturdayDinner, partySize: 99 });

          expect(api.logs.wideEvents()).toMatchObject([
            {
              level: 'warn',
              outcome: 'refused',
              'error.type': 'reservation.party_too_large',
              partySize: 99,
              maxCapacity: 4,
            },
          ]);
        });
      });

      describe('when the input does not match the schema', () => {
        it('should reject it before calling the use case (tool error)', async () => {
          const result = await book({ ...saturdayDinner, partySize: 'two' });

          expect(result.isError).toBe(true);
        });
      });

      describe('when a user with no customer record books', () => {
        it('should refuse it (tool error reservation.not_yours)', async () => {
          const outsider = userToken({ sub: 'user-outsider' });

          const result = await book(saturdayDinner, outsider);

          expectToolError(result, 'reservation.not_yours');
        });
      });
    });
  });

  const saturdayDinnerForTwo = { restaurantId, partySize: 2, date: SATURDAY_DINNER.date, time: SATURDAY_DINNER.time };

  function checkAvailability(args: Record<string, unknown>, token = anaToken): Promise<CallToolResult> {
    return api.callTool('check_availability', args, { token });
  }

  describe('check-availability (check_availability)', () => {
    describe('given Casa Xantar with every table free', () => {
      describe('when a customer checks availability', () => {
        it('should answer yes (result)', async () => {
          const result = await checkAvailability(saturdayDinnerForTwo);

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({ available: true });
        });
      });

      describe('when a service account checks availability', () => {
        it('should answer it (result)', async () => {
          const result = await checkAvailability(saturdayDinnerForTwo, api.serviceAccountKey);

          expect(result.isError).toBeUndefined();
        });
      });

      describe('when the party is bigger than every table', () => {
        it('should answer no, with the reason (result)', async () => {
          const result = await checkAvailability({ ...saturdayDinnerForTwo, partySize: 99 });

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({ available: false, reason: 'reservation.party_too_large' });
        });

        it('should write the wide event with what was asked and the answer (result)', async () => {
          api.logs.clear();

          await checkAvailability({ ...saturdayDinnerForTwo, partySize: 99 });

          expect(api.logs.wideEvents()).toMatchObject([
            {
              level: 'info',
              msg: 'Check availability',
              outcome: 'ok',
              partySize: 99,
              available: false,
              unavailableReason: 'reservation.party_too_large',
              'gen_ai.tool.name': 'check_availability',
            },
          ]);
        });
      });

      describe('when the date does not exist', () => {
        it('should refuse the question (tool error reservation.invalid_time)', async () => {
          const result = await checkAvailability({ ...saturdayDinnerForTwo, date: '2026-02-30' });

          expectToolError(result, 'reservation.invalid_time');
        });
      });
    });
  });

  function cancel(reservationId: string, token = anaToken): Promise<CallToolResult> {
    return api.callTool('cancel_reservation', { restaurantId, reservationId }, { token });
  }

  describe('cancel-reservation (cancel_reservation)', () => {
    describe('given a reservation of the customer that starts in two months', () => {
      describe('when the customer cancels it', () => {
        it('should cancel it (result)', async () => {
          const result = await cancel(FAR.anaMcp);

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({ id: FAR.anaMcp, status: 'cancelled' });
        });
      });

      describe('when it was already cancelled', () => {
        it('should refuse it (tool error reservation.not_cancellable)', async () => {
          expectToolError(await cancel(ALREADY_CANCELLED), 'reservation.not_cancellable');
        });
      });
    });

    describe('given a reservation that starts in an hour', () => {
      describe('when its customer tries to cancel it', () => {
        it('should say it is too late (tool error reservation.too_late_to_cancel)', async () => {
          expectToolError(await cancel(SOON.anaTooLate), 'reservation.too_late_to_cancel');
        });
      });

      describe('when staff cancel it', () => {
        it('should cancel it (result)', async () => {
          const result = await cancel(SOON.staff, staffToken);

          expect(result.structuredContent).toStrictEqual({ id: SOON.staff, status: 'cancelled' });
        });
      });
    });

    describe('given the reservation of another customer', () => {
      describe('when a customer tries to cancel it', () => {
        it('should answer not found (tool error reservation.not_found)', async () => {
          expectToolError(await cancel(FAR.xoan), 'reservation.not_found');
        });
      });
    });
  });
});
