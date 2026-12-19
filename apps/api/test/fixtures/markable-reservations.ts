import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { testUuid } from '#test/builders/prisma/ids.js';
import { PrismaReservationBuilder } from '#test/builders/prisma/reservation.builder.js';
import { exampleTable } from '#test/fixtures/casa-xantar.js';

// Each test marks its own reservation, so none depends on another. The clock is 2026-12-01T10:00Z, so all of these
// have started. Ana's reservations that have not started are in cancellable-reservations.ts.
const RESERVATIONS = {
  started: { id: testUuid(401), table: 'T1', start: '2026-12-01T08:00:00Z' },
  startedToo: { id: testUuid(402), table: 'T3', start: '2026-12-01T08:00:00Z' },
  startedAgain: { id: testUuid(403), table: 'T1', start: '2026-11-30T08:00:00Z' },
  /** Already marked: it cannot be marked twice. */
  noShow: { id: testUuid(411), table: 'T1', start: '2026-11-29T08:00:00Z', status: 'no_show' },
} as const;

type Name = keyof typeof RESERVATIONS;

export const MARKABLE_IDS = Object.fromEntries(
  Object.entries(RESERVATIONS).map(([name, { id }]) => [name, id]),
) as Record<Name, string>;

export async function prepareMarkableReservations(prisma: PrismaService): Promise<void> {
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
