import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { testUuid } from '#test/builders/prisma/ids.js';
import { PrismaReservationBuilder } from '#test/builders/prisma/reservation.builder.js';
import { exampleTable, XOAN } from '#test/fixtures/casa-xantar.js';

// Each test cancels its own reservation, so none depends on another. The clock is 2026-12-01T10:00Z.
// A table holds one reservation at a time: they differ by date, or by table when they share a time.
const RESERVATIONS = {
  /** Ana's, two months ahead: she may cancel it. */
  far: { id: testUuid(301), table: 'T1', start: '2027-02-01T20:00:00Z' },
  farToo: { id: testUuid(302), table: 'T1', start: '2027-02-02T20:00:00Z' },
  farAgain: { id: testUuid(303), table: 'T1', start: '2027-02-03T20:00:00Z' },
  /** Xoan's: Ana may not cancel it. */
  xoans: { id: testUuid(304), table: 'T1', start: '2027-02-04T20:00:00Z', customerId: XOAN.id },
  /** Ana's, an hour ahead: too late for her, not for staff. */
  soon: { id: testUuid(311), table: 'T1', start: '2026-12-01T11:00:00Z' },
  soonForStaff: { id: testUuid(312), table: 'T3', start: '2026-12-01T11:00:00Z' },
  /** Ana's, already cancelled. */
  cancelled: { id: testUuid(321), table: 'T1', start: '2027-02-05T20:00:00Z', status: 'cancelled' },
} as const;

type Name = keyof typeof RESERVATIONS;

export const RESERVATION_IDS = Object.fromEntries(
  Object.entries(RESERVATIONS).map(([name, { id }]) => [name, id]),
) as Record<Name, string>;

export async function prepareCancellableReservations(prisma: PrismaService): Promise<void> {
  await Promise.all(
    Object.values(RESERVATIONS).map(({ table, start, ...reservation }) => {
      const startsAt = new Date(start);
      return new PrismaReservationBuilder(prisma).save({
        ...reservation,
        tableId: exampleTable(table).id,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 90 * 60_000),
      });
    }),
  );
}
