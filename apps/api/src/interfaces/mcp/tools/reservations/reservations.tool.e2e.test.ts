import type { CallToolResult } from '@modelcontextprotocol/client';
import { describe, expect, it } from 'vitest';

import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { PrismaCustomerBuilder } from '#test/builders/prisma/customer.builder.js';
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
import { expectToolError, useTestApp } from '#test/support/e2e.js';

// The clock is frozen on 2026-12-01; 2026-12-12 is a Saturday, and Madrid is on UTC+1 in December.

const restaurantId = CASA_XANTAR.id;
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const anaToken = userToken({
  sub: ANA.userId,
  customerId: ANA.id,
  memberships: [{ restaurantId, role: 'customer' }],
});

const staffToken = userToken({ sub: 'user-staff', memberships: [{ restaurantId, role: 'staff' }] });

async function prepareScenario(prisma: PrismaService): Promise<void> {
  await new PrismaRestaurantBuilder(prisma).save();

  const shifts = CASA_XANTAR_SHIFT_TIMES.map((shift) => new PrismaShiftBuilder(prisma).save(shift));
  const tableSaves = ['T1', 'T3'].map((code) => new PrismaTableBuilder(prisma).save(exampleTable(code)));
  const customerSaves = [new PrismaCustomerBuilder(prisma).save(), new PrismaCustomerBuilder(prisma).save(XOAN)];

  await Promise.all([...shifts, ...tableSaves, ...customerSaves]);
  await prepareCancellableReservations(prisma);
  await prepareMarkableReservations(prisma);
  await prepareModifiableReservations(prisma);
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
          const result = await cancel(RESERVATION_IDS.farAgain);

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({ id: RESERVATION_IDS.farAgain, status: 'cancelled' });
        });
      });

      describe('when it was already cancelled', () => {
        it('should refuse it (tool error reservation.not_cancellable)', async () => {
          expectToolError(await cancel(RESERVATION_IDS.cancelled), 'reservation.not_cancellable');
        });
      });
    });

    describe('given a reservation that has already started', () => {
      describe('when its customer tries to cancel it', () => {
        it('should say it is too late (tool error reservation.too_late_to_cancel)', async () => {
          expectToolError(await cancel(RESERVATION_IDS.soon), 'reservation.too_late_to_cancel');
        });
      });

      describe('when staff cancel it', () => {
        it('should cancel it (result)', async () => {
          const result = await cancel(RESERVATION_IDS.soonForStaff, staffToken);

          expect(result.structuredContent).toStrictEqual({ id: RESERVATION_IDS.soonForStaff, status: 'cancelled' });
        });
      });
    });

    describe('given the reservation of another customer', () => {
      describe('when a customer tries to cancel it', () => {
        it('should answer not found (tool error reservation.not_found)', async () => {
          expectToolError(await cancel(RESERVATION_IDS.xoans), 'reservation.not_found');
        });
      });
    });
  });
  describe('modify-reservation (modify_reservation)', () => {
    function modify(reservationId: string, args: Record<string, unknown>, token = anaToken): Promise<CallToolResult> {
      return api.callTool('modify_reservation', { restaurantId, reservationId, ...args }, { token });
    }

    describe('given a reservation of the customer that starts in two months', () => {
      describe('when the customer changes its time and party size', () => {
        it('should change it (result)', async () => {
          const result = await modify(MODIFIABLE_IDS.mineOverMcp, { partySize: 3, time: '21:30' });

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({
            id: MODIFIABLE_IDS.mineOverMcp,
            tableCode: 'T3',
            status: 'confirmed',
            date: '2027-03-09',
            time: '21:30',
            timeZone: 'Europe/Madrid',
            startsAt: '2027-03-09T20:30:00Z',
            endsAt: '2027-03-09T22:00:00Z',
          });
        });
      });
    });

    describe('given the reservation of another customer', () => {
      describe('when a customer tries to change it', () => {
        it('should answer not found (tool error reservation.not_found)', async () => {
          expectToolError(await modify(MODIFIABLE_IDS.xoans, { partySize: 2, time: '21:30' }), 'reservation.not_found');
        });
      });
    });

    describe('given a reservation that has already started', () => {
      describe('when its customer tries to change it', () => {
        it('should say it is too late (tool error reservation.too_late_to_modify)', async () => {
          expectToolError(
            await modify(MODIFIABLE_IDS.soon, { partySize: 2, time: '13:30' }),
            'reservation.too_late_to_modify',
          );
        });
      });
    });
  });

  describe('mark-no-show (mark_no_show)', () => {
    function markNoShow(reservationId: string, token = staffToken): Promise<CallToolResult> {
      return api.callTool('mark_no_show', { restaurantId, reservationId }, { token });
    }

    describe('given a confirmed reservation that has started', () => {
      describe('when staff mark it as a no-show', () => {
        it('should mark it (result)', async () => {
          const result = await markNoShow(MARKABLE_IDS.started);

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({ id: MARKABLE_IDS.started, status: 'no_show' });
        });
      });

      describe('when it is already a no-show', () => {
        it('should refuse it (tool error reservation.not_markable_as_no_show)', async () => {
          expectToolError(await markNoShow(MARKABLE_IDS.noShow), 'reservation.not_markable_as_no_show');
        });
      });
    });

    describe('given a reservation that has not started', () => {
      describe('when staff try to mark it', () => {
        it('should say it is too early (tool error reservation.not_started)', async () => {
          expectToolError(await markNoShow(RESERVATION_IDS.soon), 'reservation.not_started');
        });
      });
    });

    describe('given a customer', () => {
      describe('when they try to mark a no-show', () => {
        it('should refuse them (tool error auth.forbidden)', async () => {
          expectToolError(await markNoShow(MARKABLE_IDS.startedToo, anaToken), 'auth.forbidden');
        });
      });
    });
  });
});
