import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { TableCodeTakenError } from '#modules/restaurants/domain/restaurant.errors.js';
import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { PrismaRestaurantBuilder } from '#test/builders/prisma/restaurant.builder.js';
import { PrismaShiftBuilder } from '#test/builders/prisma/shift.builder.js';
import { PrismaTableBuilder } from '#test/builders/prisma/table.builder.js';
import { CASA_XANTAR, exampleTable, SATURDAY_DINNER_SHIFT } from '#test/fixtures/casa-xantar.js';
import { startDatabaseContainer, type TestDatabase } from '#test/support/testcontainers.setup.js';

import { PrismaRestaurantRepository } from './prisma-restaurant.repository.js';

let database: TestDatabase | undefined;
let repository: PrismaRestaurantRepository;

const RESTAURANT_ID = CASA_XANTAR.id;
const UNKNOWN_RESTAURANT_ID = MISSING_ID;
const terraceTable = exampleTable('P1');

async function saveTable(table: { id: string; code: string; capacity: number; zone: 'terrace' }): Promise<void> {
  if (!database) throw new Error('The database is not started');
  await new PrismaTableBuilder(database.prisma).save({ ...table, restaurantId: RESTAURANT_ID });
}

async function prepareScenario(prisma: PrismaService): Promise<void> {
  await new PrismaRestaurantBuilder(prisma).save();
  await new PrismaShiftBuilder(prisma).save(SATURDAY_DINNER_SHIFT);
  await new PrismaTableBuilder(prisma).save(terraceTable);
}

describe('PrismaRestaurantRepository', () => {
  beforeAll(async () => {
    database = await startDatabaseContainer('restaurants-repository');
    repository = new PrismaRestaurantRepository(database.prisma);
    await prepareScenario(database.prisma);
  });

  afterAll(async () => {
    await database?.stop();
  });

  describe('findById', () => {
    describe('given a stored restaurant with a shift and a table', () => {
      it('should return the restaurant with its shifts and tables', async () => {
        const restaurant = await repository.findById(RESTAURANT_ID);
        if (!restaurant) throw new Error('Expected restaurant to be found');

        expect({
          ...restaurant,
          timeZone: restaurant.timeZone.value,
        }).toStrictEqual({
          id: RESTAURANT_ID,
          name: 'Casa Xantar',
          timeZone: 'Europe/Madrid',
          reservationDurationMinutes: 90,
          slotIntervalMinutes: 15,
          noShowThreshold: 3,
          shifts: [{ id: SATURDAY_DINNER_SHIFT.id, weekday: 6, opensAt: '20:30', closesAt: '23:30' }],
          tables: [{ id: terraceTable.id, code: 'P1', capacity: 2, zone: 'terrace' }],
        });
      });
    });

    describe('given no restaurant with the requested id', () => {
      it('should return null', async () => {
        expect(await repository.findById(UNKNOWN_RESTAURANT_ID)).toBeNull();
      });
    });
  });

  describe('addShift', () => {
    describe('given a stored restaurant', () => {
      it('should store the shift so findById returns it', async () => {
        const shift = { id: '01900000-0000-7000-8000-000000001900', weekday: 1, opensAt: '13:00', closesAt: '16:00' };

        await repository.addShift(RESTAURANT_ID, shift);

        const restaurant = await repository.findById(RESTAURANT_ID);
        expect(restaurant?.shifts).toContainEqual(shift);
      });
    });
  });

  describe('removeShift', () => {
    describe('given a stored shift', () => {
      it('should delete it and say so, then say it was not there', async () => {
        const removed = await repository.removeShift(RESTAURANT_ID, SATURDAY_DINNER_SHIFT.id);
        const removedAgain = await repository.removeShift(RESTAURANT_ID, SATURDAY_DINNER_SHIFT.id);

        expect([removed, removedAgain]).toStrictEqual([true, false]);
      });
    });

    describe('given a shift of another restaurant', () => {
      it('should leave it alone and say it was not there', async () => {
        const shift = { id: '01900000-0000-7000-8000-000000001901', weekday: 3, opensAt: '13:00', closesAt: '16:00' };
        await repository.addShift(RESTAURANT_ID, shift);

        const removed = await repository.removeShift(UNKNOWN_RESTAURANT_ID, shift.id);

        expect(removed).toBe(false);
        expect((await repository.findById(RESTAURANT_ID))?.shifts).toContainEqual(shift);
      });
    });
  });

  describe('addTable', () => {
    describe('given a new table', () => {
      it('should add it to the restaurant', async () => {
        const table = { id: '01900000-0000-7000-8000-000000002901', code: 'P9', capacity: 4, zone: 'terrace' } as const;

        await repository.addTable(RESTAURANT_ID, table);

        expect((await repository.findById(RESTAURANT_ID))?.tables).toContainEqual(table);
      });
    });

    describe('given a table with the code P1', () => {
      it('should refuse another with that code, even without asking first', async () => {
        const table = { id: '01900000-0000-7000-8000-000000002902', code: 'P1', capacity: 4, zone: 'terrace' } as const;

        await expect(repository.addTable(RESTAURANT_ID, table)).rejects.toThrow(TableCodeTakenError);
      });
    });
  });

  describe('updateTable', () => {
    describe('given a stored table', () => {
      it('should change its code, capacity and zone', async () => {
        const stored = {
          id: '01900000-0000-7000-8000-000000002903',
          code: 'U1',
          capacity: 4,
          zone: 'terrace',
        } as const;
        await saveTable(stored);

        await repository.updateTable(RESTAURANT_ID, { ...stored, code: 'B1', capacity: 1, zone: 'bar' });

        expect((await repository.findById(RESTAURANT_ID))?.tables).toContainEqual({
          ...stored,
          code: 'B1',
          capacity: 1,
          zone: 'bar',
        });
      });
    });

    describe('given a table of another restaurant', () => {
      it('should leave it alone', async () => {
        await repository.updateTable(UNKNOWN_RESTAURANT_ID, { ...terraceTable, capacity: 8 });

        expect((await repository.findById(RESTAURANT_ID))?.tables).toContainEqual(terraceTable);
      });
    });
  });

  describe('removeTable', () => {
    describe('given a stored table', () => {
      it('should remove it from the restaurant', async () => {
        const stored = {
          id: '01900000-0000-7000-8000-000000002904',
          code: 'R1',
          capacity: 4,
          zone: 'terrace',
        } as const;
        await saveTable(stored);

        await repository.removeTable(RESTAURANT_ID, stored.id);

        expect((await repository.findById(RESTAURANT_ID))?.tables.map((each) => each.id)).not.toContain(stored.id);
      });
    });

    describe('given a table of another restaurant', () => {
      it('should leave it alone', async () => {
        await repository.removeTable(UNKNOWN_RESTAURANT_ID, terraceTable.id);

        expect((await repository.findById(RESTAURANT_ID))?.tables).toContainEqual(terraceTable);
      });
    });
  });

  describe('time zone integrity', () => {
    describe('given an invalid IANA time zone', () => {
      it('should reject the restaurant at the database', async () => {
        const prisma = database?.prisma;
        if (!prisma) throw new Error('Database not started');

        await expect(
          prisma.restaurant.create({
            data: new PrismaRestaurantBuilder(prisma).build({
              id: '00000000-0000-0000-0000-000000000099',
              timeZone: 'Mars/Phobos',
            }),
          }),
        ).rejects.toThrow();
      });
    });
  });
});
