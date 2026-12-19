import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { testUuid } from '#test/builders/prisma/ids.js';
import { PrismaReservationBuilder } from '#test/builders/prisma/reservation.builder.js';
import { exampleTable, XOAN } from '#test/fixtures/casa-xantar.js';

// Each test modifies its own reservation, so none depends on another. The clock is 2026-12-01T10:00Z.
// A table holds one reservation at a time: they differ by date, or by table when they share a time.
const RESERVATIONS = {
  /** Ana's, two months ahead, a Tuesday at 21:00 in Madrid: she may modify it. */
  mine: { id: testUuid(501), table: 'T1', start: '2027-03-02T20:00:00Z' },
  mineOverMcp: { id: testUuid(502), table: 'T1', start: '2027-03-09T20:00:00Z' },
  /** Xoan's: Ana may not modify it. */
  xoans: { id: testUuid(503), table: 'T1', start: '2027-03-03T20:00:00Z', customerId: XOAN.id },
  /** Ana's, already cancelled. */
  cancelled: { id: testUuid(504), table: 'T1', start: '2027-03-04T20:00:00Z', status: 'cancelled' },
  /** Ana's, 30 minutes under way: too late for her, not for staff. */
  soon: { id: testUuid(511), table: 'T1', start: '2026-12-01T09:30:00Z' },
  soonForStaff: { id: testUuid(512), table: 'T3', start: '2026-12-01T09:30:00Z' },
} as const;

type Name = keyof typeof RESERVATIONS;

export const MODIFIABLE_IDS = Object.fromEntries(
  Object.entries(RESERVATIONS).map(([name, { id }]) => [name, id]),
) as Record<Name, string>;

export async function prepareModifiableReservations(prisma: PrismaService): Promise<void> {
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
