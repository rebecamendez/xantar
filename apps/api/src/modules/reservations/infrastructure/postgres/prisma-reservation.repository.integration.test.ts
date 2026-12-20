import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { SlotAlreadyTakenError } from '#modules/reservations/domain/reservation.errors.js';
import { Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import type { Page, PageCursor } from '#shared/domain/page.js';
import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { OTHER_RESTAURANT_ID, testUuid } from '#test/builders/prisma/ids.js';
import { PrismaReservationBuilder } from '#test/builders/prisma/reservation.builder.js';
import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';
import { startDatabaseContainer, type TestDatabase } from '#test/support/testcontainers.setup.js';

import { PrismaReservationRepository } from './prisma-reservation.repository.js';

let database: TestDatabase | undefined;
let repository: PrismaReservationRepository;

let sequence = 0;
const DINNER_ID = testUuid(100);
const OTHER_TABLE_ID = exampleTable('T2').id;
const ANOTHER_TABLE_ID = exampleTable('T3').id;
const defaultTable = exampleTable('T1');

/** The reservation `prepareScenario` saves: Ana, a party of 2 at the table T1, on the Saturday dinner. */
function savedDinner(): Reservation {
  return Reservation.restore({
    id: DINNER_ID,
    restaurantId: CASA_XANTAR.id,
    tableId: defaultTable.id,
    customerId: ANA.id,
    partySize: PartySize.of(2),
    slot: TimeSlot.restore(
      Temporal.Instant.from(SATURDAY_DINNER.startsAt),
      Temporal.Instant.from(SATURDAY_DINNER.endsAt),
    ),
    status: 'confirmed',
  });
}

/** Resolves once a transaction is blocked on a row lock, so the test never guesses how long that takes. */
async function untilATransactionWaitsForALock(prisma: PrismaService): Promise<void> {
  for (let attempt = 0; attempt < 500; attempt += 1) {
    const waiting = await prisma.$queryRaw<{ count: bigint }[]>`
      SELECT count(*) AS count FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'`;
    if ((waiting[0]?.count ?? 0n) > 0n) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('No transaction ever waited for the lock');
}

function reservationAt(startUtc: string, tableId: string = defaultTable.id): Reservation {
  sequence += 1;
  return Reservation.create({
    id: testUuid(sequence),
    restaurantId: CASA_XANTAR.id,
    tableId,
    customerId: ANA.id,
    partySize: PartySize.of(2),
    slot: TimeSlot.starting(Temporal.Instant.from(startUtc), 90),
  });
}

/** A 90-minute dinner at 21:00 Madrid time (20:00 UTC in December) on the given date. */
function dinnerOn(date: string): { startsAt: Date; endsAt: Date } {
  return { startsAt: new Date(`${date}T20:00:00Z`), endsAt: new Date(`${date}T21:30:00Z`) };
}

async function prepareScenario(prisma: PrismaService): Promise<void> {
  await new PrismaReservationBuilder(prisma).save({ id: DINNER_ID });

  // 15 December, 20:00: only inactive reservations, so nothing should block the slot.
  await new PrismaReservationBuilder(prisma).save({
    ...dinnerOn('2026-12-15'),
    status: 'cancelled',
  });
  await new PrismaReservationBuilder(prisma).save({
    tableId: OTHER_TABLE_ID,
    ...dinnerOn('2026-12-15'),
    status: 'no_show',
  });

  // 18 December, 20:00: a cancelled reservation whose table and slot a new one can take.
  await new PrismaReservationBuilder(prisma).save({
    ...dinnerOn('2026-12-18'),
    status: 'cancelled',
  });

  // 16 December, 20:00: an active reservation, but in another restaurant.
  await new PrismaReservationBuilder(prisma).save({
    restaurantId: OTHER_RESTAURANT_ID,
    ...dinnerOn('2026-12-16'),
  });
}

describe('PrismaReservationRepository', () => {
  beforeAll(async () => {
    database = await startDatabaseContainer('reservations-repository');
    repository = new PrismaReservationRepository(database.prisma);
    await prepareScenario(database.prisma);
  });

  afterAll(async () => {
    await database?.stop();
  });

  describe('findById', () => {
    describe('given a saved reservation', () => {
      it('should find it in its restaurant, whatever its status', async () => {
        const found = await repository.findById(CASA_XANTAR.id, DINNER_ID);

        expect(found).toStrictEqual(savedDinner());
      });

      it('should not find it through another restaurant', async () => {
        expect(await repository.findById(OTHER_RESTAURANT_ID, DINNER_ID)).toBeNull();
      });
    });

    describe('given an id that does not exist', () => {
      it('should find nothing', async () => {
        expect(await repository.findById(CASA_XANTAR.id, testUuid(99))).toBeNull();
      });
    });
  });

  describe('findByIdForUpdate', () => {
    describe('given a saved reservation', () => {
      it('should find it in its restaurant, and not through another one', async () => {
        const found = await repository.findByIdForUpdate(CASA_XANTAR.id, DINNER_ID);

        expect(found).toStrictEqual(savedDinner());
        expect(await repository.findByIdForUpdate(OTHER_RESTAURANT_ID, DINNER_ID)).toBeNull();
      });
    });

    describe('given two changes to the same reservation at the same moment', () => {
      it('should make the second one wait, so it sees what the first one saved', async () => {
        if (!database) throw new Error('The database should be running');
        const { prisma } = database;
        const id = testUuid(150);
        await new PrismaReservationBuilder(prisma).save({ id, ...dinnerOn('2026-12-20') });

        const lockHeld = Promise.withResolvers<undefined>();
        const release = Promise.withResolvers<undefined>();

        const cancels = prisma.runInTransaction(async () => {
          const reservation = await repository.findByIdForUpdate(CASA_XANTAR.id, id);
          if (!reservation) throw new Error('The reservation should exist');
          lockHeld.resolve(undefined);
          await release.promise;
          await repository.save(reservation.cancel());
        });
        await lockHeld.promise;
        const other = prisma.runInTransaction(() => repository.findByIdForUpdate(CASA_XANTAR.id, id));
        await untilATransactionWaitsForALock(prisma);
        release.resolve(undefined);
        const [seenByTheOther] = await Promise.all([other, cancels]);

        expect(seenByTheOther?.status).toBe('cancelled');
      });
    });

    describe('given an id that does not exist', () => {
      it('should find nothing', async () => {
        expect(await repository.findByIdForUpdate(CASA_XANTAR.id, testUuid(99))).toBeNull();
      });
    });
  });

  describe('findStartingBetween', () => {
    describe('given reservations of several days and restaurants', () => {
      it('should find those that start in the window, the earliest first, whatever their status', async () => {
        const found = await repository.findStartingBetween(
          CASA_XANTAR.id,
          Temporal.Instant.from('2026-12-15T00:00:00Z'),
          Temporal.Instant.from('2026-12-16T00:00:00Z'),
        );

        expect(found.map((reservation) => reservation.status)).toStrictEqual(['cancelled', 'no_show']);
      });

      it('should leave out the end of the window and other restaurants', async () => {
        const found = await repository.findStartingBetween(
          CASA_XANTAR.id,
          Temporal.Instant.from('2026-12-16T00:00:00Z'),
          Temporal.Instant.from('2026-12-17T00:00:00Z'),
        );

        expect(found).toStrictEqual([]);
      });
    });
  });

  describe('findPageByCustomer', () => {
    // After 15 December (two reservations at the same time, to tell ties apart) and before 18 December.
    const NOW = Temporal.Instant.from('2026-12-16T12:00:00Z');

    async function pagesOf(when: 'upcoming' | 'past', limit: number): Promise<Reservation[][]> {
      const pages: Reservation[][] = [];
      let after: PageCursor | null = null;
      do {
        const page: Page<Reservation> = await repository.findPageByCustomer(ANA.id, { when, now: NOW, limit, after });
        pages.push([...page.items]);
        after = page.next;
      } while (after);
      return pages;
    }

    const ids = (reservations: readonly Reservation[]): string[] => reservations.map(({ id }) => id);

    describe('given a customer with reservations in several restaurants and statuses', () => {
      it('should find the upcoming ones from now, the soonest first, in any status', async () => {
        const [all] = await pagesOf('upcoming', 100);

        const starts = all?.map((reservation) => reservation.slot.start.toString()) ?? [];
        expect(starts).toStrictEqual([...starts].sort());
        expect(starts.every((start) => start >= NOW.toString())).toBe(true);
        expect(all?.map((reservation) => reservation.status)).toContain('cancelled');
        expect(all?.map((reservation) => reservation.restaurantId)).toContain(OTHER_RESTAURANT_ID);
      });

      it('should find the past ones before now, the most recent first', async () => {
        const [all] = await pagesOf('past', 100);

        const starts = all?.map((reservation) => reservation.slot.start.toString()) ?? [];
        expect(starts).toStrictEqual([...starts].sort().reverse());
        expect(starts.length).toBeGreaterThan(0);
        expect(starts.every((start) => start < NOW.toString())).toBe(true);
      });

      it.each(['upcoming', 'past'] as const)('should give each %s one once across pages of one', async (when) => {
        const [all] = await pagesOf(when, 100);

        const onePerPage = await pagesOf(when, 1);

        expect(onePerPage.map(ids).flat()).toStrictEqual(ids(all ?? []));
      });

      it('should answer a next cursor only while there is another page', async () => {
        const first = await repository.findPageByCustomer(ANA.id, { when: 'past', now: NOW, limit: 1, after: null });
        const all = await repository.findPageByCustomer(ANA.id, { when: 'past', now: NOW, limit: 100, after: null });

        expect(first.next).not.toBeNull();
        expect(all.next).toBeNull();
      });
    });

    describe('given a customer with no reservations', () => {
      it('should find nothing', async () => {
        const page = await repository.findPageByCustomer(testUuid(98), {
          when: 'upcoming',
          now: NOW,
          limit: 20,
          after: null,
        });

        expect(page).toStrictEqual({ items: [], next: null });
      });
    });
  });

  describe('findActiveOverlapping', () => {
    describe('given a saved dinner reservation from 20:00 to 21:30', () => {
      it('should find it for an overlapping slot', async () => {
        const slot = TimeSlot.starting(Temporal.Instant.from(SATURDAY_DINNER.startsAt), 90);

        const found = await repository.findActiveOverlapping(CASA_XANTAR.id, slot);

        expect(found).toStrictEqual([
          Reservation.restore({
            id: DINNER_ID,
            restaurantId: CASA_XANTAR.id,
            tableId: defaultTable.id,
            customerId: ANA.id,
            partySize: PartySize.of(2),
            slot: TimeSlot.restore(
              Temporal.Instant.from(SATURDAY_DINNER.startsAt),
              Temporal.Instant.from(SATURDAY_DINNER.endsAt),
            ),
            status: 'confirmed',
          }),
        ]);
      });

      it('should not find it for a slot starting at 21:30 (half-open slots)', async () => {
        const next = TimeSlot.starting(Temporal.Instant.from(SATURDAY_DINNER.endsAt), 90);

        expect(await repository.findActiveOverlapping(CASA_XANTAR.id, next)).toStrictEqual([]);
      });
    });

    describe('given only a cancelled and a no-show reservation in the slot', () => {
      it('should find nothing (they no longer hold a table)', async () => {
        const slot = TimeSlot.starting(Temporal.Instant.from('2026-12-15T20:00:00Z'), 90);

        expect(await repository.findActiveOverlapping(CASA_XANTAR.id, slot)).toStrictEqual([]);
      });
    });

    describe('given an active reservation in the slot at another restaurant', () => {
      it('should find nothing', async () => {
        const slot = TimeSlot.starting(Temporal.Instant.from('2026-12-16T20:00:00Z'), 90);

        expect(await repository.findActiveOverlapping(CASA_XANTAR.id, slot)).toStrictEqual([]);
      });
    });
  });

  describe('findActiveOfTableEndingAfter', () => {
    describe('given a saved dinner reservation of a table, ending at 21:30', () => {
      it('should find it until it ends', async () => {
        const before = Temporal.Instant.from(SATURDAY_DINNER.startsAt).subtract({ hours: 1 });

        const found = await repository.findActiveOfTableEndingAfter(CASA_XANTAR.id, defaultTable.id, before);

        expect(found.map((reservation) => reservation.id)).toContain(DINNER_ID);
      });

      it('should not find it once it has ended', async () => {
        const ended = Temporal.Instant.from(SATURDAY_DINNER.endsAt);

        const found = await repository.findActiveOfTableEndingAfter(CASA_XANTAR.id, defaultTable.id, ended);

        expect(found.map((reservation) => reservation.id)).not.toContain(DINNER_ID);
      });

      it('should not find it for another table', async () => {
        const before = Temporal.Instant.from(SATURDAY_DINNER.startsAt).subtract({ hours: 1 });

        const found = await repository.findActiveOfTableEndingAfter(CASA_XANTAR.id, ANOTHER_TABLE_ID, before);

        expect(found.map((reservation) => reservation.id)).not.toContain(DINNER_ID);
      });
    });
  });

  describe('save', () => {
    describe('given a new reservation', () => {
      it('should store every field, so loading it returns the same reservation', async () => {
        const reservation = Reservation.create({
          id: testUuid(200),
          restaurantId: CASA_XANTAR.id,
          tableId: ANOTHER_TABLE_ID,
          customerId: ANA.id,
          partySize: PartySize.of(4),
          slot: TimeSlot.starting(Temporal.Instant.from('2026-12-17T13:00:00Z'), 90),
        });

        await repository.save(reservation);

        expect(await repository.findActiveOverlapping(CASA_XANTAR.id, reservation.slot)).toStrictEqual([reservation]);
      });
    });

    describe('given a cancelled reservation in the same slot on the same table', () => {
      it('should save it (the cancelled one no longer holds the table)', async () => {
        await expect(repository.save(reservationAt('2026-12-18T20:00:00Z'))).resolves.toBeUndefined();
      });
    });

    describe('given another reservation overlapping it on the same table', () => {
      it('should reject it (exclusion constraint)', async () => {
        await repository.save(reservationAt('2026-12-13T10:00:00Z'));

        await expect(repository.save(reservationAt('2026-12-13T11:00:00Z'))).rejects.toThrow(SlotAlreadyTakenError);
      });
    });

    describe('given another reservation in the same slot on another table', () => {
      it('should save it', async () => {
        await repository.save(reservationAt('2026-12-14T10:00:00Z', OTHER_TABLE_ID));

        await expect(repository.save(reservationAt('2026-12-14T10:00:00Z', ANOTHER_TABLE_ID))).resolves.toBeUndefined();
      });
    });
  });
});
