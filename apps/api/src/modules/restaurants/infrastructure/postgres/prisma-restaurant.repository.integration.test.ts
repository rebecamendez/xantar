import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { MISSING_ID } from '#test/builders/prisma/ids.js';
import { PrismaRestaurantBuilder } from '#test/builders/prisma/restaurant.builder.js';
import { PrismaShiftBuilder } from '#test/builders/prisma/shift.builder.js';
import { PrismaTableBuilder } from '#test/builders/prisma/table.builder.js';
import { CASA_XANTAR, exampleTable, SATURDAY_DINNER_SHIFT } from '#test/fixtures/casa-xantar.js';
import { startDatabaseContainer, type TestDatabase } from '#test/support/testcontainers.setup.js';

import type { PrismaService } from '../../../../shared/infrastructure/postgres/prisma.service.js';
import { PrismaRestaurantRepository } from './prisma-restaurant.repository.js';

let database: TestDatabase | undefined;
let repository: PrismaRestaurantRepository;

const RESTAURANT_ID = CASA_XANTAR.id;
const UNKNOWN_RESTAURANT_ID = MISSING_ID;
const terraceTable = exampleTable('P1');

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
